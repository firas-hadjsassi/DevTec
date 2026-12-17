package com.devtec.gestionstages.exception;

public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }

    public ResourceNotFoundException(String entite, Long id) {
        super(entite + " introuvable (id = " + id + ")");
    }
}