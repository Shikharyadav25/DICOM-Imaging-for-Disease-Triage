package com.yourproject.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.*;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Value("${aws.region:us-east-1}")
    private String awsRegion;

    @Value("${aws.cognito.user-pool-id:}")
    private String cognitoUserPoolId;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/health", "/api/health", "/actuator/**", "/error").permitAll()
                // Allow AI service callback without requiring clinician interactive login
                .requestMatchers(HttpMethod.POST, "/api/studies/*/inference-callback").permitAll()
                // Permit public read of health and study endpoints if Cognito is not enabled in environment, or enforce auth
                .requestMatchers("/api/studies/**").permitAll() // permits dev/local access and authorizes JWT if provided
                .anyRequest().permitAll()
            );

        if (cognitoUserPoolId != null && !cognitoUserPoolId.trim().isEmpty() && !cognitoUserPoolId.contains("example")) {
            http.oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt
                    .decoder(jwtDecoder())
                    .jwtAuthenticationConverter(jwtAuthenticationConverter())
                )
            );
        }

        return http.build();
    }

    @Bean
    public JwtDecoder jwtDecoder() {
        if (cognitoUserPoolId != null && !cognitoUserPoolId.trim().isEmpty() && !cognitoUserPoolId.contains("example")) {
            String jwkSetUri = String.format("https://cognito-idp.%s.amazonaws.com/%s/.well-known/jwks.json", awsRegion, cognitoUserPoolId);
            return NimbusJwtDecoder.withJwkSetUri(jwkSetUri).build();
        }
        // Fallback dummy decoder for local development / test mock
        return token -> Jwt.withTokenValue(token)
                .header("alg", "none")
                .claim("sub", "dev-user")
                .claim("email", "dev@example.com")
                .claim("cognito:groups", List.of("ROLE_RADIOLOGIST", "ROLE_CLINICIAN"))
                .build();
    }

    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(new CognitoRoleConverter());
        return converter;
    }

    public static class CognitoRoleConverter implements Converter<Jwt, Collection<GrantedAuthority>> {
        private final JwtGrantedAuthoritiesConverter defaultAuthoritiesConverter = new JwtGrantedAuthoritiesConverter();

        @Override
        public Collection<GrantedAuthority> convert(Jwt jwt) {
            Collection<GrantedAuthority> authorities = new ArrayList<>(defaultAuthoritiesConverter.convert(jwt));

            // Extract Cognito user pool groups (e.g. ["Radiologists", "Clinicians", "Admin"])
            Object groupsObj = jwt.getClaims().get("cognito:groups");
            if (groupsObj instanceof List<?> groupList) {
                for (Object group : groupList) {
                    if (group != null) {
                        String groupName = group.toString().trim();
                        String role = groupName.toUpperCase().startsWith("ROLE_") ? groupName.toUpperCase() : "ROLE_" + groupName.toUpperCase();
                        authorities.add(new SimpleGrantedAuthority(role));
                    }
                }
            }

            // Extract custom:role or role claim if present
            Object roleObj = jwt.getClaims().get("custom:role");
            if (roleObj == null) {
                roleObj = jwt.getClaims().get("role");
            }
            if (roleObj instanceof String roleStr && !roleStr.trim().isEmpty()) {
                String role = roleStr.toUpperCase().startsWith("ROLE_") ? roleStr.toUpperCase() : "ROLE_" + roleStr.toUpperCase();
                authorities.add(new SimpleGrantedAuthority(role));
            }

            return authorities;
        }
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of("*"));
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setExposedHeaders(List.of("Authorization", "Content-Disposition"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
