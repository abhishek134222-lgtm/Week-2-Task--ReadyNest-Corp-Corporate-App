package com.readynestcorp.security;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.jwk.source.JWKSource;
import com.nimbusds.jose.jwk.source.JWKSourceBuilder;
import com.nimbusds.jose.proc.JWSVerificationKeySelector;
import com.nimbusds.jose.proc.SecurityContext;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.proc.ConfigurableJWTProcessor;
import com.nimbusds.jwt.proc.DefaultJWTClaimsVerifier;
import com.nimbusds.jwt.proc.DefaultJWTProcessor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.util.Date;
import java.util.List;
import java.util.Set;

@Service
public class GoogleIdTokenVerifierService {

    public record VerifiedGoogleUser(String email, String name) {}

    private static final String GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
    private static final Set<String> VALID_ISSUERS = Set.of("https://accounts.google.com", "accounts.google.com");

    private final String googleClientId;
    private volatile ConfigurableJWTProcessor<SecurityContext> jwtProcessor;

    public GoogleIdTokenVerifierService(@Value("${app.google.client-id:}") String googleClientId) {
        this.googleClientId = googleClientId;
    }

    public VerifiedGoogleUser verify(String idToken) {
        if (googleClientId == null || googleClientId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Google Sign-In is not configured on the server (GOOGLE_CLIENT_ID is unset)."
            );
        }
        try {
            ConfigurableJWTProcessor<SecurityContext> processor = getOrCreateProcessor();
            JWTClaimsSet claims = processor.process(idToken, null);
            return validateClaims(claims);
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired Google ID token");
        }
    }

    public VerifiedGoogleUser validateClaims(JWTClaimsSet claims) {
        if (claims == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Google ID token");
        }
        String issuer = claims.getIssuer();
        if (issuer == null || !VALID_ISSUERS.contains(issuer)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Google token issuer");
        }
        List<String> audience = claims.getAudience();
        if (audience == null || !audience.contains(googleClientId)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Google token audience");
        }
        Date expiration = claims.getExpirationTime();
        if (expiration == null || expiration.before(new Date())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google ID token has expired");
        }
        Boolean emailVerified;
        try {
            emailVerified = claims.getBooleanClaim("email_verified");
        } catch (Exception e) {
            emailVerified = false;
        }
        if (!Boolean.TRUE.equals(emailVerified)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google email is not verified");
        }
        String email;
        String name;
        try {
            email = claims.getStringClaim("email");
            name = claims.getStringClaim("name");
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google token missing email claim");
        }
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google token missing email claim");
        }
        return new VerifiedGoogleUser(email.trim().toLowerCase(), name != null ? name.trim() : email);
    }

    private ConfigurableJWTProcessor<SecurityContext> getOrCreateProcessor() throws Exception {
        if (jwtProcessor == null) {
            synchronized (this) {
                if (jwtProcessor == null) {
                    JWKSource<SecurityContext> keySource = JWKSourceBuilder
                            .create(URI.create(GOOGLE_JWKS_URL).toURL())
                            .build();
                    ConfigurableJWTProcessor<SecurityContext> processor = new DefaultJWTProcessor<>();
                    processor.setJWSKeySelector(new JWSVerificationKeySelector<>(JWSAlgorithm.RS256, keySource));
                    processor.setJWTClaimsSetVerifier(new DefaultJWTClaimsVerifier<>(
                            new JWTClaimsSet.Builder().audience(googleClientId).build(),
                            Set.of("sub", "iss", "aud", "exp", "email", "email_verified")
                    ));
                    this.jwtProcessor = processor;
                }
            }
        }
        return jwtProcessor;
    }
}

