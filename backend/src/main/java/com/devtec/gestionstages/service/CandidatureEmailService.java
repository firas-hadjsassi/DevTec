package com.devtec.gestionstages.service;

import com.devtec.gestionstages.entity.Candidature;
import com.devtec.gestionstages.entity.StatutCandidature;
import jakarta.mail.internet.MimeMessage;
import java.nio.charset.StandardCharsets;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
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
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            if (expediteur != null && !expediteur.isBlank()) {
                helper.setFrom(expediteur);
            }
            helper.setTo(candidature.getEmail());
            helper.setSubject(titre(candidature.getStatut()));
            helper.setText(contenuTexte(candidature), contenuHtml(candidature));
            mailSender.send(message);
            log.info("Email de notification ({}) envoyé pour la candidature {} à {}",
                    candidature.getStatut(), candidature.getId(), candidature.getEmail());
        } catch (Exception exception) {
            log.error("Impossible d'envoyer l'email de candidature {} à {}",
                    candidature.getId(), candidature.getEmail(), exception);
        }
    }

    private String titre(StatutCandidature statut) {
        return statut == StatutCandidature.ACCEPTEE
                ? "Votre candidature chez DevTec a été acceptée"
                : "Votre candidature chez DevTec a été refusée";
    }

    private String contenuTexte(Candidature candidature) {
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

    private String contenuHtml(Candidature candidature) {
        boolean acceptee = candidature.getStatut() == StatutCandidature.ACCEPTEE;
        String nom = echapperHtml(candidature.getNomCandidat());
        String projet = echapperHtml(candidature.getProjet().getTitre());
        String couleurStatut = acceptee ? "#166534" : "#9f1239";
        String fondStatut = acceptee ? "#dcfce7" : "#fff1f2";
        String libelleStatut = acceptee ? "Candidature acceptée" : "Candidature non retenue";
        String titreDecision = acceptee
                ? "Votre candidature a été acceptée"
                : "Votre candidature n'a pas été retenue";
        String messagePrincipal = acceptee
                ? "Nous avons le plaisir de vous informer que votre candidature a été acceptée."
                : "Après étude, nous sommes au regret de vous informer que votre candidature n'a pas été retenue.";
        String messageSuite = acceptee
                ? "Notre équipe RH vous contactera prochainement pour vous communiquer les prochaines étapes."
                : "Nous vous remercions de l'intérêt porté à cette offre et vous souhaitons pleine réussite dans vos recherches.";

        return """
                <!doctype html>
                <html lang="fr" xmlns="http://www.w3.org/1999/xhtml">
                  <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#334155;">
                    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
                      Votre candidature pour le projet « %s » : %s.
                    </div>
                    <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0"
                           style="background-color:#f1f5f9;">
                      <tr>
                        <td align="center" style="padding:28px 16px;">
                          <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"
                                 style="width:100%%;max-width:600px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:14px;">
                            <tr>
                              <td height="4" style="height:4px;background-color:#14b8a6;font-size:0;line-height:4px;">&nbsp;</td>
                            </tr>
                            <tr>
                              <td bgcolor="#0f2744" style="padding:24px 32px;background-color:#0f2744;">
                                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                  <tr>
                                    <td width="42" height="42" align="center" valign="middle"
                                        style="width:42px;height:42px;border-radius:10px;background-color:#14b8a6;color:#0f2744;font-size:22px;font-weight:bold;">
                                      D
                                    </td>
                                    <td style="padding-left:14px;">
                                      <span style="display:block;font-size:22px;line-height:1.2;font-weight:bold;color:#ffffff;letter-spacing:0.2px;">
                                        DevTec
                                      </span>
                                      <span style="display:block;margin-top:5px;font-size:11px;line-height:1.4;font-weight:bold;letter-spacing:1.2px;color:#cbd5e1;">
                                        GESTION DES STAGES
                                      </span>
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding:34px 36px 32px;">
                                <span style="display:inline-block;padding:7px 12px;border-radius:999px;background-color:%s;color:%s;font-size:12px;line-height:1.3;font-weight:bold;">
                                  %s
                                </span>
                                <h1 style="margin:20px 0 12px;font-size:24px;line-height:1.3;color:#0f2744;">
                                  %s
                                </h1>
                                <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#334155;">
                                  Bonjour <strong style="color:#0f2744;">%s</strong>,
                                </p>
                                <p style="margin:0 0 10px;font-size:15px;line-height:1.7;color:#334155;">
                                  %s
                                </p>
                                <p style="margin:0 0 24px;font-size:15px;line-height:1.7;color:#334155;">
                                  %s
                                </p>
                                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0"
                                       style="background-color:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #14b8a6;border-radius:8px;">
                                  <tr>
                                    <td style="padding:16px 18px;">
                                      <span style="display:block;margin-bottom:7px;font-size:11px;line-height:1.4;font-weight:bold;letter-spacing:1px;color:#64748b;">
                                        OFFRE DE STAGE
                                      </span>
                                      <span style="font-size:15px;line-height:1.5;font-weight:bold;color:#0f2744;">%s</span>
                                    </td>
                                  </tr>
                                </table>
                                <p style="margin:26px 0 0;font-size:15px;line-height:1.7;color:#334155;">
                                  Cordialement,<br><strong style="color:#0f2744;">L'équipe DevTec</strong>
                                </p>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding:18px 32px;border-top:1px solid #e2e8f0;background-color:#f8fafc;font-size:12px;line-height:1.6;color:#64748b;">
                                Message automatique concernant le suivi de votre candidature.
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </body>
                </html>
                """.formatted(projet, libelleStatut, fondStatut, couleurStatut, libelleStatut,
                titreDecision, nom, messagePrincipal, messageSuite, projet);
    }

    private String echapperHtml(String valeur) {
        if (valeur == null) {
            return "";
        }
        return valeur.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
