const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// POST /webhooks/connection-status - Recebe atualizações de status da API
router.post('/connection-status', async (req, res) => {
  try {
    const { connection_id, status, phone_number, qr_code } = req.body;
    
    console.log('📡 Webhook received:', { connection_id, status, phone_number });
    
    // Buscar conexão pelo ID da API
    const [connections] = await pool.execute(
      'SELECT * FROM whatsapp_connections WHERE api_connection_id = ?',
      [connection_id]
    );
    
    if (connections.length === 0) {
      console.warn('Connection not found for webhook:', connection_id);
      return res.status(200).json({ received: true, warning: 'Connection not found locally' });
    }
    
    // Atualizar status
    const updates = ['status = ?'];
    const params = [status];
    
    if (phone_number) {
      updates.push('phone_number = ?');
      params.push(phone_number);
    }
    
    if (qr_code) {
      updates.push('qr_code = ?');
      params.push(qr_code);
    }
    
    params.push(connection_id);
    
    await pool.execute(
      `UPDATE whatsapp_connections SET ${updates.join(', ')} WHERE api_connection_id = ?`,
      params
    );
    
    console.log('✅ Connection updated via webhook:', connection_id, '->', status);
    
    res.json({ success: true, message: 'Webhook processed successfully' });
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /webhooks/message - Recebe mensagens (para futuras implementações)
router.post('/message', async (req, res) => {
  try {
    const { connection_id, from, to, message, timestamp } = req.body;
    
    console.log('📨 Message webhook:', { connection_id, from, to });
    
    // TODO: Implementar processamento de mensagens
    // Por ora, apenas loga
    
    res.json({ success: true, message: 'Message received' });
  } catch (error) {
    console.error('Error processing message webhook:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /webhooks/health - Health check para webhooks
router.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    endpoints: [
      'POST /connection-status',
      'POST /message'
    ]
  });
});

module.exports = router;
