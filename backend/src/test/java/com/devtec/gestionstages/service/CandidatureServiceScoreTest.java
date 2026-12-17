package com.devtec.gestionstages.service;

import static org.junit.jupiter.api.Assertions.*;

import com.devtec.gestionstages.entity.*;

import java.util.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class CandidatureServiceScoreTest {

	private NiveauEtudes licence;
	private NiveauEtudes master;
	private Competence java;
	private Competence sql;
	private ProjetStage projet;

	@BeforeEach
	void init() {
		licence = niveau(1L);
		master = niveau(2L);
		java = competence(1L);
		sql = competence(2L);
		projet = new ProjetStage();
		projet.setNiveauxSouhaites(new HashSet<>(Set.of(licence)));
		projet.setCompetences(new ArrayList<>(List.of(compProjet(java, 3), compProjet(sql, 1))));
	}

	@Test
	void candidatParfait_score100() {
		Candidature c = candidature(licence, java, sql);
		assertEquals(100.0, CandidatureService.calculerScore(c), 0.01);
	}

	@Test
	void bonNiveau_uneCompetence_poids3sur4() {
		Candidature c = candidature(licence, java);
		assertEquals(82.5, CandidatureService.calculerScore(c), 0.01);
	}

	@Test
	void bonNiveau_competenceFaible_poids1sur4() {
		Candidature c = candidature(licence, sql);
		assertEquals(47.5, CandidatureService.calculerScore(c), 0.01);
	}

	@Test
	void mauvaisNiveau_toutesCompetences() {
		Candidature c = candidature(master, java, sql);
		assertEquals(70.0, CandidatureService.calculerScore(c), 0.01);
	}

	@Test
	void mauvaisNiveau_aucuneCompetence_score0() {
		Candidature c = candidature(master);
		assertEquals(0.0, CandidatureService.calculerScore(c), 0.01);
	}

	@Test
	void projetSansCompetencesRequises_obtientLesPointsCompetences() {
		projet.setCompetences(new ArrayList<>());
		Candidature c = candidature(licence);
		assertEquals(100.0, CandidatureService.calculerScore(c), 0.01);
	}

	private Candidature candidature(NiveauEtudes niveau, Competence... comps) {
		Candidature c = new Candidature();
		c.setProjet(projet);
		c.setNiveau(niveau);
		c.setCompetences(new HashSet<>(Set.of(comps)));
		return c;
	}

	private NiveauEtudes niveau(Long id) {
		NiveauEtudes n = new NiveauEtudes();
		n.setId(id);
		return n;
	}

	private Competence competence(Long id) {
		Competence c = new Competence();
		c.setId(id);
		return c;
	}

	private CompetenceProjet compProjet(Competence comp, int poids) {
		CompetenceProjet cp = new CompetenceProjet();
		cp.setCompetence(comp);
		cp.setPoids(poids);
		return cp;
	}
}