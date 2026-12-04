USE amar_ao_proximo;

-- Aula 4 - Usuario de demonstracao
-- Senha de teste: Teste@123

INSERT INTO usuario (nome, email, senha_hash)
VALUES (
    'Administrador',
    'admin@amarproximo.com',
    '$2b$10$bPDO94hYzBxjAFWWPjFBpePGS0wygmvl72bUX8ovCkTzn1Gwh5lgu'
)
ON DUPLICATE KEY UPDATE email = email;
