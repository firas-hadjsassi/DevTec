package com.devtec.gestionstages.service;

import com.devtec.gestionstages.entity.Candidature;
import com.devtec.gestionstages.entity.StatutCandidature;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class CandidatureEmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.from:}")
    private String expediteur;

    @Value("${spring.mail.username:}")
    private String username;

    @Value("${spring.mail.password:}")
    private String password;

    @Value("${spring.mail.properties.mail.smtp.auth:true}")
    private boolean smtpAuth = true;

    public void envoyerNotificationStatut(Candidature candidature) {
        if (candidature == null) {
            return;
        }

        if (candidature.getStatut() != StatutCandidature.ACCEPTEE
                && candidature.getStatut() != StatutCandidature.REFUSEE) {
            log.warn("Email non envoyé : statut {} non notifiable pour la candidature {}",
                    candidature.getStatut(), candidature.getId());
            return;
        }

        if (candidature.getEmail() == null || candidature.getEmail().isBlank()) {
            log.warn("Email non envoyé : adresse candidat manquante pour la candidature {}", candidature.getId());
            return;
        }

        if (smtpAuth && (username == null || username.isBlank() || password == null || password.isBlank())) {
            log.error(
                    "Email non envoyé pour la candidature {} : configurez MAIL_USERNAME et MAIL_PASSWORD "
                            + "(et utilisez un mot de passe d'application Gmail)",
                    candidature.getId());
            return;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            if (expediteur != null && !expediteur.isBlank()) {
                message.setFrom(expediteur);
            }
            message.setTo(candidature.getEmail());
            message.setSubject(titre(candidature.getStatut()));
            message.setText(contenu(candidature));
            mailSender.send(message);
            log.info("Email de notification ({}) envoyé pour la candidature {} à {}",
                    candidature.getStatut(), candidature.getId(), candidature.getEmail());
        } catch (MailException | IllegalArgumentException exception) {
            log.error("Impossible d'envoyer l'email de candidature {} à {}",
                    candidature.getId(), candidature.getEmail(), exception);
        }
    }

    private String titre(StatutCandidature statut) {
        return statut == StatutCandidature.ACCEPTEE
                ? "Votre candidature chez DevTec a été acceptée"
                : "Votre candidature chez DevTec a été refusée";
    }

    private String contenu(Candidature candidature) {
        if (candidature.getStatut() == StatutCandidature.ACCEPTEE) {
            return String.format(
                    "Bonjour %s,%n%n"
                            + "Nous avons le plaisir de vous informer que votre candidature pour le projet "
                            + "\"%s\" a été acceptée.%n"
                            + "Notre équipe RH vous contactera prochainement avec les prochaines étapes.%n%n"
                            + "Cordialement,%n"
                            + "L'équipe DevTec",
                    candidature.getNomCandidat(),
                    candidature.getProjet().getTitre());
        }

        return String.format(
                "Bonjour %s,%n%n"
                        + "Nous vous remercions pour votre candidature au projet \"%s\".%n"
                        + "Après étude, nous sommes au regret de vous informer qu'elle n'a pas été retenue.%n"
                        + "Nous vous souhaitons pleine réussite dans vos recherches.%n%n"
                        + "Cordialement,%n"
                        + "L'équipe DevTec",
                candidature.getNomCandidat(),
                candidature.getProjet().getTitre());
    }
}
