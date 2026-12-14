# Financeiro Tech Você

Caixa projetado, contas a pagar e a receber, rotina diária, previsão de vendas e DRE.
Site estático (GitHub Pages) + banco de dados Supabase com login. Nenhum dado financeiro fica neste repositório.

## Arquivos
- `index.html` – o sistema
- `adapter.js` – conexão com o Supabase (login, dados em tempo real, comprovantes)
- `config.js` – URL e chave pública (anon) do projeto Supabase
- `1-estrutura.sql` – tabelas, permissões e pasta de comprovantes (rodar uma vez no SQL Editor)

## Segurança
- Só usuários cadastrados em Authentication > Users conseguem ler ou gravar (RLS).
- Desligue o cadastro aberto: Authentication > Sign In / Providers > Email > desmarcar "Allow new users to sign up".
- A chave anon é pública por natureza; a proteção vem do login + RLS.
