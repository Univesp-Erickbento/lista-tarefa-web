# Changelog

Todas as mudanças relevantes deste projeto serão registradas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [0.1.2] - 2026-12-04

### Alterado
- Listagem de tarefas do dia agora usa `inicio` e `fim` no fuso local do navegador.
- Atualizada a assinatura de `listarTarefas` para suportar período local e filtros existentes.

### Corrigido
- Evitado o cálculo incorreto de “hoje” baseado em UTC no Dashboard.

## [0.1.1] - 2026-12-03

### Alterado
- Renomeada a ação de criar tarefa no início para **Atribuir tarefa**, refletindo que a tarefa é escolhida no catálogo e vinculada a um membro da família.
- Atualizados os textos do modal e os estados de envio para usar a linguagem de atribuição.

## [0.1.0] - 2026-09-21

### Adicionado
- Estrutura inicial do frontend em React, TypeScript e Vite.
- Telas de login, cadastro, recuperação de senha, início, catálogo e família.
- Modal para criar tarefas a partir do catálogo e atribuí-las a membros da família.
