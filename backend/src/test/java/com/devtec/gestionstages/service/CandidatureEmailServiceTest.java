package com.devtec.gestionstages.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.devtec.gestionstages.entity.Candidature;
import com.devtec.gestionstages.entity.ProjetStage;
import com.devtec.gestionstages.entity.StatutCandidature;
import jakarta.mail.Multipart;
import jakarta.mail.Part;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import java.util.ArrayList;
import java.util.List;
import java.util.Properties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.MailSendException;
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
    void envoieEmailAcceptation() throws Exception {
        preparerMimeMessage();
        Candidature candidature = creerCandidature(StatutCandidature.ACCEPTEE, "candidat@example.com");

        emailService.envoyerNotificationStatut(candidature);

        ArgumentCaptor<MimeMessage> captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender).send(captor.capture());

        MimeMessage message = captor.getValue();
        assertEquals("rh@devtec.tn", message.getFrom()[0].toString());
        assertEquals("candidat@example.com", message.getAllRecipients()[0].toString());
        assertEquals("Votre candidature chez DevTec a été acceptée", message.getSubject());
        List<String> contenus = contenusTexte(message);
        assertEquals(2, contenus.size());
        assertTrue(contenus.stream().anyMatch(texte -> texte.contains("Sirine Ben Ali")));
        assertTrue(contenus.stream().anyMatch(texte -> texte.contains("Migration vers Oracle")), contenus.toString());
        assertTrue(contenus.stream().anyMatch(texte -> texte.contains("acceptée")), contenus.toString());
        assertTrue(contenus.stream().anyMatch(texte -> texte.contains("#0f2744")), contenus.toString());
        assertTrue(contenus.stream().anyMatch(texte -> texte.contains("Votre candidature a été acceptée")),
                contenus.toString());
        assertTrue(contenus.stream().anyMatch(texte -> texte.contains("<html")), contenus.toString());
    }

    @Test
    void envoieEmailRefus() throws Exception {
        preparerMimeMessage();
        Candidature candidature = creerCandidature(StatutCandidature.REFUSEE, "candidat@example.com");

        emailService.envoyerNotificationStatut(candidature);

        ArgumentCaptor<MimeMessage> captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender).send(captor.capture());

        MimeMessage message = captor.getValue();
        assertEquals("Votre candidature chez DevTec a été refusée", message.getSubject());
        List<String> contenus = contenusTexte(message);
        assertTrue(contenus.stream().anyMatch(texte -> texte.contains("n'a pas été retenue")), contenus.toString());
    }

    @Test
    void echappeLesDonneesUtilisateurDansLeHtml() throws Exception {
        preparerMimeMessage();
        Candidature candidature = creerCandidature(StatutCandidature.ACCEPTEE, "candidat@example.com");
        candidature.setNomCandidat("<Sirine & équipe>");
        candidature.getProjet().setTitre("<Projet> & API");

        emailService.envoyerNotificationStatut(candidature);

        ArgumentCaptor<MimeMessage> captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender).send(captor.capture());
        String html = contenusTexte(captor.getValue()).stream()
                .filter(texte -> texte.contains("<html"))
                .findFirst()
                .orElseThrow();

        assertTrue(html.contains("&lt;Sirine &amp; équipe&gt;"));
        assertTrue(html.contains("&lt;Projet&gt; &amp; API"));
        assertFalse(html.contains("<Projet>"));
    }

    @Test
    void neNotifiePasQuandStatutEnAttente() {
        Candidature candidature = creerCandidature(StatutCandidature.EN_ATTENTE, "candidat@example.com");

        emailService.envoyerNotificationStatut(candidature);

        verify(mailSender, never()).send(any(MimeMessage.class));
    }

    @Test
    void neNotifiePasQuandEmailManquant() {
        Candidature candidature = creerCandidature(StatutCandidature.ACCEPTEE, "   ");

        emailService.envoyerNotificationStatut(candidature);

        verify(mailSender, never()).send(any(MimeMessage.class));
    }

    @Test
    void neNotifiePasQuandIdentifiantsSmtpManquantsAvecAuthActivee() {
        ReflectionTestUtils.setField(emailService, "username", "");
        ReflectionTestUtils.setField(emailService, "password", "");
        Candidature candidature = creerCandidature(StatutCandidature.ACCEPTEE, "candidat@example.com");

        emailService.envoyerNotificationStatut(candidature);

        verify(mailSender, never()).send(any(MimeMessage.class));
    }

    @Test
    void envoieEmailSansIdentifiantsQuandAuthDesactivee() {
        preparerMimeMessage();
        ReflectionTestUtils.setField(emailService, "username", "");
        ReflectionTestUtils.setField(emailService, "password", "");
        ReflectionTestUtils.setField(emailService, "smtpAuth", false);
        Candidature candidature = creerCandidature(StatutCandidature.ACCEPTEE, "candidat@example.com");

        emailService.envoyerNotificationStatut(candidature);

        verify(mailSender).send(any(MimeMessage.class));
    }

    @Test
    void nePropagePasErreurSmtp() {
        preparerMimeMessage();
        doThrow(new MailSendException("SMTP indisponible"))
                .when(mailSender).send(any(MimeMessage.class));
        Candidature candidature = creerCandidature(StatutCandidature.REFUSEE, "candidat@example.com");

        assertDoesNotThrow(() -> emailService.envoyerNotificationStatut(candidature));
    }

    private void preparerMimeMessage() {
        when(mailSender.createMimeMessage())
                .thenAnswer(invocation -> new MimeMessage(Session.getInstance(new Properties())));
    }

    private static List<String> contenusTexte(Part part) throws Exception {
        List<String> contenus = new ArrayList<>();
        if (part instanceof MimeMessage message) {
            message.saveChanges();
        }
        collecterContenus(part, contenus);
        return contenus;
    }

    private static void collecterContenus(Part part, List<String> contenus) throws Exception {
        if (part.isMimeType("text/plain") || part.isMimeType("text/html")) {
            contenus.add(part.getContent().toString());
            return;
        }

        Object contenu = part.getContent();
        if (contenu instanceof Multipart multipart) {
            for (int i = 0; i < multipart.getCount(); i++) {
                collecterContenus(multipart.getBodyPart(i), contenus);
            }
        }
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
