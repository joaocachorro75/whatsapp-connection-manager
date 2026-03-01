# WhatsApp Connection Manager

Sistema para gerenciar conexões WhatsApp dos clientes do SaaS To-Ligado.

## 🚀 Funcionalidades

- **Listar conexões** - GET `/connections`
- **Criar conexão** - POST `/connections`
- **Atualizar conexão** - PUT `/connections/:id`
- **Remover conexão** - DELETE `/connections/:id`
- **Status da conexão** - GET `/connections/:id/status`
- **QR Code** - GET `/connections/:id/qr`
- **Webhooks** - POST `/webhooks/connection-status`

## 📦 Instalação

```bash
# Clone o repositório
git clone https://github.com/joaocachorro75/whatsapp-connection-manager.git
cd whatsapp-connection-manager

# Instale as dependências
npm install

# Configure as variáveis de ambiente
cp .env.example .env
# Edite o arquivo .env com suas configurações

# Inicie o servidor
npm start
```

## 🔧 Variáveis de Ambiente

| Variável | Descrição | Padrão |
|----------|-----------|--------|
| `PORT` | Porta do servidor | 3000 |
| `NODE_ENV` | Ambiente | development |
| `API_BASE_URL` | URL base da API WhatsApp | - |
| `API_KEY` | Chave da API | - |
| `DB_HOST` | Host do MySQL | localhost |
| `DB_PORT` | Porta do MySQL | 3306 |
| `DB_NAME` | Nome do banco | saasql |
| `DB_USER` | Usuário do banco | root |
| `DB_PASSWORD` | Senha do banco | - |

## 🐳 Docker

```bash
# Build
docker build -t whatsapp-connection-manager .

# Run
docker run -p 3000:3000 --env-file .env whatsapp-connection-manager
```

## 📡 API Endpoints

### Conexões

```bash
# Listar todas
GET /connections

# Filtrar por cliente
GET /connections?client_id=123

# Filtrar por status
GET /connections?status=connected

# Criar nova
POST /connections
{
  "client_id": "123",
  "connection_name": "Loja XYZ",
  "phone_number": "+5511999999999"
}

# Atualizar
PUT /connections/:id
{
  "connection_name": "Novo Nome",
  "status": "connected"
}

# Deletar
DELETE /connections/:id

# Status
GET /connections/:id/status

# QR Code
GET /connections/:id/qr
```

### Webhooks

```bash
# Status da conexão
POST /webhooks/connection-status
{
  "connection_id": "abc123",
  "status": "connected",
  "phone_number": "+5511999999999"
}

# Mensagens (futuro)
POST /webhooks/message
```

## 🗄️ Banco de Dados

Tabela `whatsapp_connections`:

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | INT | ID único |
| `client_id` | VARCHAR(255) | ID do cliente SaaS |
| `connection_name` | VARCHAR(255) | Nome da conexão |
| `phone_number` | VARCHAR(50) | Número do WhatsApp |
| `status` | ENUM | pending, connected, disconnected, error |
| `qr_code` | TEXT | QR Code para conexão |
| `api_connection_id` | VARCHAR(255) | ID na API externa |
| `metadata` | JSON | Dados extras |
| `created_at` | TIMESTAMP | Data de criação |
| `updated_at` | TIMESTAMP | Última atualização |

## 📝 Licença

MIT - Becloud @ To-Ligado.com
