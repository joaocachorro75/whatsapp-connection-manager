const express = require('express');
const router = express.Router();
const axios = require('axios');
const { pool } = require('../db');

const API_BASE_URL = process.env.API_BASE_URL;
const API_KEY = process.env.API_KEY;

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Authorization': `Bearer ${API_KEY}`,
    'Content-Type': 'application/json'
  }
});

// GET /connections - Lista todas conexões
router.get('/', async (req, res) => {
  try {
    const { client_id, status } = req.query;
    
    let sql = 'SELECT * FROM whatsapp_connections WHERE 1=1';
    const params = [];
    
    if (client_id) {
      sql += ' AND client_id = ?';
      params.push(client_id);
    }
    
    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }
    
    sql += ' ORDER BY created_at DESC';
    
    const [rows] = await pool.execute(sql, params);
    res.json({ success: true, data: rows, count: rows.length });
  } catch (error) {
    console.error('Error listing connections:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /connections/:id - Obtém uma conexão específica
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      'SELECT * FROM whatsapp_connections WHERE id = ?',
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Connection not found' });
    }
    
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error getting connection:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /connections - Cria nova conexão
router.post('/', async (req, res) => {
  try {
    const { client_id, connection_name, phone_number, metadata } = req.body;
    
    if (!client_id || !connection_name) {
      return res.status(400).json({ 
        success: false, 
        error: 'client_id and connection_name are required' 
      });
    }
    
    // Criar conexão na API externa
    let apiResponse = null;
    try {
      const response = await apiClient.post('', {
        name: connection_name,
        phone: phone_number,
        client_id: client_id
      });
      apiResponse = response.data;
    } catch (apiError) {
      console.warn('External API call failed, continuing with local only:', apiError.message);
    }
    
    // Salvar no banco local
    const [result] = await pool.execute(
      `INSERT INTO whatsapp_connections 
       (client_id, connection_name, phone_number, api_connection_id, metadata, status) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        client_id,
        connection_name,
        phone_number || null,
        apiResponse?.id || null,
        metadata ? JSON.stringify(metadata) : null,
        'pending'
      ]
    );
    
    const [newConnection] = await pool.execute(
      'SELECT * FROM whatsapp_connections WHERE id = ?',
      [result.insertId]
    );
    
    res.status(201).json({ 
      success: true, 
      data: newConnection[0],
      api_response: apiResponse
    });
  } catch (error) {
    console.error('Error creating connection:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /connections/:id - Atualiza conexão
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { connection_name, phone_number, status, metadata } = req.body;
    
    // Verificar se existe
    const [existing] = await pool.execute(
      'SELECT * FROM whatsapp_connections WHERE id = ?',
      [id]
    );
    
    if (existing.length === 0) {
      return res.status(404).json({ success: false, error: 'Connection not found' });
    }
    
    // Atualizar na API externa se tiver ID
    if (existing[0].api_connection_id) {
      try {
        await apiClient.put(`/${existing[0].api_connection_id}`, {
          name: connection_name,
          phone: phone_number
        });
      } catch (apiError) {
        console.warn('External API update failed:', apiError.message);
      }
    }
    
    // Atualizar no banco local
    const updates = [];
    const params = [];
    
    if (connection_name) {
      updates.push('connection_name = ?');
      params.push(connection_name);
    }
    
    if (phone_number !== undefined) {
      updates.push('phone_number = ?');
      params.push(phone_number);
    }
    
    if (status) {
      updates.push('status = ?');
      params.push(status);
    }
    
    if (metadata !== undefined) {
      updates.push('metadata = ?');
      params.push(JSON.stringify(metadata));
    }
    
    if (updates.length > 0) {
      params.push(id);
      await pool.execute(
        `UPDATE whatsapp_connections SET ${updates.join(', ')} WHERE id = ?`,
        params
      );
    }
    
    const [updated] = await pool.execute(
      'SELECT * FROM whatsapp_connections WHERE id = ?',
      [id]
    );
    
    res.json({ success: true, data: updated[0] });
  } catch (error) {
    console.error('Error updating connection:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /connections/:id - Remove conexão
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Verificar se existe
    const [existing] = await pool.execute(
      'SELECT * FROM whatsapp_connections WHERE id = ?',
      [id]
    );
    
    if (existing.length === 0) {
      return res.status(404).json({ success: false, error: 'Connection not found' });
    }
    
    // Remover da API externa se tiver ID
    if (existing[0].api_connection_id) {
      try {
        await apiClient.delete(`/${existing[0].api_connection_id}`);
      } catch (apiError) {
        console.warn('External API delete failed:', apiError.message);
      }
    }
    
    // Remover do banco local
    await pool.execute('DELETE FROM whatsapp_connections WHERE id = ?', [id]);
    
    res.json({ success: true, message: 'Connection deleted successfully' });
  } catch (error) {
    console.error('Error deleting connection:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /connections/:id/status - Status da conexão
router.get('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    
    const [rows] = await pool.execute(
      'SELECT id, client_id, connection_name, phone_number, status, created_at, updated_at FROM whatsapp_connections WHERE id = ?',
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Connection not found' });
    }
    
    const connection = rows[0];
    
    // Buscar status atualizado da API externa
    if (connection.api_connection_id) {
      try {
        const response = await apiClient.get(`/${connection.api_connection_id}/status`);
        connection.external_status = response.data;
      } catch (apiError) {
        console.warn('External API status check failed:', apiError.message);
      }
    }
    
    res.json({ success: true, data: connection });
  } catch (error) {
    console.error('Error getting connection status:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /connections/:id/qr - QR Code da conexão
router.get('/:id/qr', async (req, res) => {
  try {
    const { id } = req.params;
    
    const [rows] = await pool.execute(
      'SELECT * FROM whatsapp_connections WHERE id = ?',
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Connection not found' });
    }
    
    const connection = rows[0];
    
    // Buscar QR Code da API externa
    let qrCode = connection.qr_code;
    
    if (connection.api_connection_id) {
      try {
        const response = await apiClient.get(`/${connection.api_connection_id}/qr`);
        qrCode = response.data.qr_code || response.data.qr;
        
        // Atualizar QR no banco local
        await pool.execute(
          'UPDATE whatsapp_connections SET qr_code = ? WHERE id = ?',
          [qrCode, id]
        );
      } catch (apiError) {
        console.warn('External API QR fetch failed:', apiError.message);
      }
    }
    
    if (!qrCode) {
      return res.status(404).json({ 
        success: false, 
        error: 'QR Code not available. Connection may not be in pending state.' 
      });
    }
    
    res.json({ 
      success: true, 
      data: {
        connection_id: id,
        connection_name: connection.connection_name,
        qr_code: qrCode
      }
    });
  } catch (error) {
    console.error('Error getting QR code:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
