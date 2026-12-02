package com.tecnocampus.LS2.protube_back.services;

import com.tecnocampus.LS2.protube_back.entities.UserAccount;
import com.tecnocampus.LS2.protube_back.model.LoginRequest;
import com.tecnocampus.LS2.protube_back.repositories.UserAccountRepository;
import com.tecnocampus.LS2.protube_back.support.PostgreSqlIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;

class GoogleAccountServiceTest extends PostgreSqlIntegrationTest {
    @Autowired GoogleAccountService google;
    @Autowired UserAccountRepository users;
    @Autowired UserService local;
    @Autowired PlatformTransactionManager transactions;

    private String unique() { return UUID.randomUUID().toString(); }

    @Test
    void createsPasswordlessAccountAndReusesSubjectWithoutChangingProfileOrEmail() {
        String subject = unique();
        String email = unique() + "@example.test";
        Long id = google.authenticate(subject, email.toUpperCase(), true, "Ana", "Test", "Ana Test");
        UserAccount saved = users.findById(id).orElseThrow();
        assertEquals(email, saved.getEmail());
        assertNull(saved.getPasswordHash());
        assertEquals(subject, saved.getGoogleSubject());
        assertEquals("Ana Test", saved.getPublicName());
        assertEquals(id, google.authenticate(subject, unique() + "@example.test", true, "Changed", "", "Changed"));
        assertEquals("Ana", users.findById(id).orElseThrow().getFirstName());
        assertEquals(email, users.findById(id).orElseThrow().getEmail());
        assertThrows(InvalidCredentialsException.class, () -> local.login(new LoginRequest(email, "password123")));
    }

    @Test
    void rejectsEmailOfExistingLocalOrDifferentGoogleAccountWithoutLinking() {
        String email = unique() + "@example.test";
        UserAccount existing = users.saveAndFlush(new UserAccount(email, unique(), "Old", "User", "original-hash"));
        var exception = assertThrows(GoogleAccountException.class,
                () -> google.authenticate(unique(), email.toUpperCase(), true, "New", "User", "New User"));
        assertEquals("existing_account", exception.getCode());
        UserAccount unchanged = users.findById(existing.getId()).orElseThrow();
        assertEquals("original-hash", unchanged.getPasswordHash());
        assertNull(unchanged.getGoogleSubject());
        assertEquals("Old", unchanged.getFirstName());
        String googleEmail = unique() + "@example.test";
        google.authenticate(unique(), googleEmail, true, null, null, null);
        assertEquals("existing_account", assertThrows(GoogleAccountException.class,
                () -> google.authenticate(unique(), googleEmail, true, "", "", "")).getCode());
    }

    @Test
    void rejectsUnverifiedMissingInvalidAndReservedClaimsBeforeCreatingAccounts() {
        long count = users.count();
        assertThrows(GoogleAccountException.class, () -> google.authenticate(null, "a@example.test", true, "", "", ""));
        assertThrows(GoogleAccountException.class, () -> google.authenticate(" ", "a@example.test", true, "", "", ""));
        assertThrows(GoogleAccountException.class, () -> google.authenticate("x".repeat(256), "a@example.test", true, "", "", ""));
        assertThrows(GoogleAccountException.class, () -> google.authenticate(unique(), null, true, "", "", ""));
        assertThrows(GoogleAccountException.class, () -> google.authenticate(unique(), "invalid", true, "", "", ""));
        assertThrows(GoogleAccountException.class, () -> google.authenticate(unique(), "a@example.test", false, "", "", ""));
        assertThrows(GoogleAccountException.class, () -> google.authenticate(unique(), "a".repeat(255) + "@example.test", true, "", "", ""));
        assertThrows(GoogleAccountException.class, () -> google.authenticate(unique(), "admin@protube.local", true, "", "", ""));
        assertThrows(GoogleAccountException.class, () -> google.authenticate(unique(), VideoImportService.IMPORT_USER_EMAIL, true, "", "", ""));
        assertEquals(count, users.count());
    }

    @Test
    void boundsOptionalProfileNamesAndSupportsMissingNames() {
        Long id = google.authenticate(unique(), unique() + "@example.test", true, " x ".repeat(100), null, null);
        UserAccount saved = users.findById(id).orElseThrow();
        assertEquals(100, saved.getFirstName().length());
        assertEquals("", saved.getLastName());
        assertEquals(saved.getAccountName(), saved.getPublicName());
    }

    @Test
    void concurrentFirstLoginsCreateExactlyOneIdentity() throws Exception {
        String subject = unique();
        String email = unique() + "@example.test";
        var barrier = new CyclicBarrier(4);
        List<Callable<Long>> requests = new ArrayList<>();
        for (int i = 0; i < 4; i++) requests.add(() -> {
            barrier.await(10, TimeUnit.SECONDS);
            return google.authenticate(subject, email, true, "Concurrent", "", "");
        });
        try (var executor = Executors.newFixedThreadPool(4)) {
            var results = executor.invokeAll(requests);
            Long id = results.getFirst().get(20, TimeUnit.SECONDS);
            for (var result : results) assertEquals(id, result.get(20, TimeUnit.SECONDS));
            assertEquals(id, users.findByGoogleSubject(subject).orElseThrow().getId());
        }
    }

    @Test
    void databaseRejectsAccountsWithoutAnyAuthenticationMethod() {
        TransactionTemplate tx = new TransactionTemplate(transactions);
        assertThrows(DataIntegrityViolationException.class, () -> tx.execute(status ->
                users.saveAndFlush(new UserAccount(unique() + "@example.test", unique(), "", "", null))));
    }
}
