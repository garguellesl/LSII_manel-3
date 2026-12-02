package com.tecnocampus.LS2.protube_back.services;

import com.tecnocampus.LS2.protube_back.configuration.DemoAdminSettings;
import com.tecnocampus.LS2.protube_back.entities.UserAccount;
import com.tecnocampus.LS2.protube_back.repositories.UserAccountRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.Locale;
import java.util.UUID;

@Service
public class GoogleAccountService {
    private final UserAccountRepository users;
    private final DemoAdminSettings demo;
    private final TransactionTemplate transaction;

    public GoogleAccountService(UserAccountRepository users, DemoAdminSettings demo,
                                PlatformTransactionManager transactions) {
        this.users = users;
        this.demo = demo;
        this.transaction = new TransactionTemplate(transactions);
    }

    public Long authenticate(String subject, String email, boolean emailVerified,
                             String firstName, String lastName, String displayName) {
        if (subject == null || subject.isBlank() || subject.length() > 255 || !emailVerified
                || email == null || email.length() > 255
                || !email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")) {
            throw new GoogleAccountException("invalid_identity");
        }
        String normalizedEmail = email.toLowerCase(Locale.ROOT);
        if (normalizedEmail.equals(VideoImportService.IMPORT_USER_EMAIL) || normalizedEmail.equals(demo.email())) {
            throw new GoogleAccountException("existing_account");
        }
        try {
            return transaction.execute(status -> {
                var existing = users.findByGoogleSubject(subject);
                if (existing.isPresent()) return existing.get().getId();
                if (users.existsByEmailIgnoreCase(normalizedEmail)) {
                    // The same subject may have committed between the first lookup and this query.
                    return users.findByGoogleSubject(subject).map(UserAccount::getId)
                            .orElseThrow(() -> new GoogleAccountException("existing_account"));
                }
                UserAccount account = UserAccount.fromGoogle(subject, normalizedEmail, "google_" + UUID.randomUUID(),
                        name(firstName), name(lastName), name(displayName));
                return users.saveAndFlush(account).getId();
            });
        } catch (DataIntegrityViolationException exception) {
            // Retry the lookup in a fresh transaction after a concurrent first login commits.
            return transaction.execute(status -> users.findByGoogleSubject(subject)
                    .map(UserAccount::getId).orElseThrow(() -> new GoogleAccountException("existing_account")));
        }
    }

    private static String name(String value) {
        String trimmed = value == null ? "" : value.strip();
        return trimmed.length() > 100 ? trimmed.substring(0, 100) : trimmed;
    }
}
