# 📦 Order Orchestrator (Backend Challenge)

Aplicação backend robusta para orquestração de pedidos, desenvolvida com foco em assincronismo, resiliência, escalabilidade e documentação viva.

## ✨ Principais Features Implementadas

* **Ingestão de Pedidos via Webhook:** Endpoint otimizado para alta disponibilidade.
* **Idempotência:** Garantia de processamento único por pedido (baseado em chave única no banco), evitando duplicidade mesmo com retries de webhooks externos.
* **Processamento Assíncrono:** Uso de filas (Bull/Redis) para desacoplar o recebimento do processamento pesado (enriquecimento de dados).
* **Validação Rigorosa:** Uso de `class-validator` para garantir integridade dos dados (Payload, Tipos e Estrutura aninhada).
* **Documentação Automática:** Swagger (OpenAPI) integrado para exploração e testes da API.
* **Listagem Otimizada:** Endpoints administrativos com **paginação** e **filtros** dinâmicos.

## 🛠️ Stack Tecnológica

* **Framework:** NestJS
* **Language:** TypeScript
* **Database:** PostgreSQL (via TypeORM)
* **Queue/Cache:** Redis (via Bull)
* **Docs:** Swagger (OpenAPI 3.0)
* **Infrastructure:** Docker & Docker Compose

## 🚀 Como Rodar o Projeto

### 1. Pré-requisitos
Certifique-se de ter instalado:
* Docker & Docker Compose
* Node.js (LTS)

### 2. Configuração do Ambiente
Crie um arquivo `.env` na raiz do projeto. Você pode usar os valores abaixo para rodar localmente com o Docker Compose incluso:

```env
PORT=3000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=desafio_user
DB_PASSWORD=desafio_password
DB_NAME=orders_db
DB_SYNCHRONIZE=false # Usamos migrations para controle de schema

# Redis (Queue)
REDIS_HOST=localhost
REDIS_PORT=6379

# External APIs
EXCHANGE_API_URL=[https://economia.awesomeapi.com.br/last/USD-BRL](https://economia.awesomeapi.com.br/last/USD-BRL)
```

### 3. Subindo a InfraestruturaInicie os containers do PostgreSQL e Redis em background:
```Bash
docker-compose up -d
```

### 4. Setup do Banco de Dados (Migrations)Com os containers rodando, execute as migrations para criar as tabelas necessárias:
```Bash
npm run migration:run
```
### 5. Executando a AplicaçãoBash# Modo de desenvolvimento (com hot-reload)
```Bash
npm run start:dev
```
A aplicação estará rodando em: http://localhost:3000

## 📚 Documentação da API (Swagger)
A documentação interativa está disponível e detalhada com exemplos de payload.
Acesse através do navegador:👉 http://localhost:3000/api 