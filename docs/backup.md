# Cópia de segurança do EstudaAí

A rotina `.github/workflows/backup.yml` roda todo dia às 2h23 (Acre) e só funciona com este repositório **privado**.
Se ele voltar a ser público, as cópias já guardadas também ficam ao alcance de outras pessoas: apague-as antes.

- **Banco** (todo dia, guardado por 90 dias): questões, respostas, contas de usuário e planos.
- **Arquivos** (aos domingos, guardados por 8 dias): editais, biblioteca, leituras e sumários. O prazo é curto porque
  são mais de 200 MB por cópia e o espaço gratuito do GitHub é limitado. Baixe uma cópia por mês para o seu computador.

Rodando à mão (Actions > "Backup do EstudaAí" > Run workflow), copia os dois.

## Segredos necessários (GitHub > Settings > Secrets and variables > Actions)

- `ESTUDAAI_BANCO_URL`: no Supabase, botão Connect > Session pooler, já com a senha do banco.
- `ESTUDAAI_CHAVE_SECRETA`: no Supabase, Settings > API Keys > chave secreta (`sb_secret_...`). Ela dá acesso total
  ao projeto: crie uma só para o backup e nunca a coloque em código ou conversa.
- `BACKUP_SENHA`: senha que protege as cópias (16 caracteres ou mais). **Guarde em papel ou no gerenciador de senhas.
  Sem ela a cópia não abre, e ninguém consegue recuperar.**

## Como abrir e restaurar

As cópias ficam em GitHub > aba Actions > "Backup do EstudaAí" > escolha o dia > Artifacts.

```bash
# banco (pede a BACKUP_SENHA); restaure num banco vazio
gpg --decrypt --output banco.dump estudaai-banco-AAAA-MM-DD.dump.gpg
pg_restore --no-owner --no-privileges --dbname "ENDERECO_DO_BANCO_NOVO" banco.dump

# arquivos
gpg --decrypt estudaai-arquivos-AAAA-MM-DD.tar.gpg | tar -xf -
```

Teste a restauração a cada 3 meses.
