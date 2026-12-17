package com.devtec.gestionstages.service;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.devtec.gestionstages.entity.Candidature;
import com.devtec.gestionstages.entity.ProjetStage;
import com.devtec.gestionstages.entity.StatutCandidature;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class CandidatureEmailServiceTest {

    @Mock
    private JavaMailSender mailSender;

    private CandidatureEmailService emailService;

    @BeforeEach
    void setUp() {
        emailService = new CandidatureEmailService(mailSender);
        ReflectionTestUtils.setField(emailService, "expediteur", "rh@devtec.tn");
        ReflectionTestUtils.setField(emailService, "username", "rh@devtec.tn");
        ReflectionTestUtils.setField(emailService, "password", "app-password");
        ReflectionTestUtils.setField(emailService, "smtpAuth", true);
    }

    @Test
    void envoieEmailAcceptation() {
        Candidature candidature = creerCandidature(StatutCandidature.ACCEPTEE, "candidat@example.com");

        emailService.envoyerNotificationStatut(candidature);

        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(captor.capture());

        SimpleMailMessage message = captor.getValue();
        assertEquals("rh@devtec.tn", message.getFrom());
        assertArrayEquals(new String[] { "candidat@example.com" }, message.getTo());
        assertEquals("Votre candidature chez DevTec a été acceptée", message.getSubject());
        assertTrue(message.getText().contains("Sirine Ben Ali"));
        assertTrue(message.getText().contains("Migration vers Oracle"));
        assertTrue(message.getText().contains("acceptée"));
    }

    @Test
    void envoieEmailRefus() {
        Candidature candidature = creerCandidature(StatutCandidature.REFUSEE, "candidat@example.com");

        emailService.envoyerNotificationStatut(candidature);

        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(captor.capture());

        SimpleMailMessage message = captor.getValue();
        assertEquals("Votre candidature chez DevTec a été refusée", message.getSubject());
        assertTrue(message.getText().contains("n'a pas été retenue"));
    }

    @Test
    void neNotifiePasQuandStatutEnAttente() {
        Candidature candidature = creerCandidature(StatutCandidature.EN_ATTENTE, "candidat@example.com");

        emailService.envoyerNotificationStatut(candidature);

        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }

    @Test
    void neNotifiePasQuandEmailManquant() {
        Candidature candidature = creerCandidature(StatutCandidature.ACCEPTEE, "   ");

        emailService.envoyerNotificationStatut(candidature);

        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }

    @Test
    void neNotifiePasQuandIdentifiantsSmtpManquantsAvecAuthActivee() {
        ReflectionTestUtils.setField(emailService, "username", "");
        ReflectionTestUtils.setField(emailService, "password", "");
        Candidature candidature = creerCandidature(StatutCandidature.ACCEPTEE, "candidat@example.com");

        emailService.envoyerNotificationStatut(candidature);

        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }

    @Test
    void envoieEmailSansIdentifiantsQuandAuthDesactivee() {
        ReflectionTestUtils.setField(emailService, "username", "");
        ReflectionTestUtils.setField(emailService, "password", "");
        ReflectionTestUtils.setField(emailService, "smtpAuth", false);
        Candidature candidature = creerCandidature(StatutCandidature.ACCEPTEE, "candidat@example.com");

        emailService.envoyerNotificationStatut(candidature);

        verify(mailSender).send(any(SimpleMailMessage.class));
    }

    @Test
    void nePropagePasErreurSmtp() {
        doThrow(new MailSendException("SMTP indisponible"))
                .when(mailSender).send(any(SimpleMailMessage.class));
        Candidature candidature = creerCandidature(StatutCandidature.REFUSEE, "candidat@example.com");

        assertDoesNotThrow(() -> emailService.envoyerNotificationStatut(candidature));
    }

    private static Candidature creerCandidature(StatutCandidature statut, String email) {
        ProjetStage projet = new ProjetStage();
        projet.setId(1L);
        projet.setTitre("Migration vers Oracle");

        Candidature candidature = new Candidature();
        candidature.setId(42L);
        candidature.setNomCandidat("Sirine Ben Ali");
        candidature.setEmail(email);
        candidature.setStatut(statut);
        candidature.setProjet(projet);
        return candidature;
    }
}
