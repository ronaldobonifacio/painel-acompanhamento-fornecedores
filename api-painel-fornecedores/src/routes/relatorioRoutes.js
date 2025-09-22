const express = require('express');
const router = express.Router();
const { pool, checkDatabaseHealth, sql } = require('../config/database');

router.get('/relatorio/:ano/:mes', async (req, res) => {
    try {
        // Validação dos parâmetros
        const { ano, mes } = req.params;
        const year = parseInt(ano);
        const month = parseInt(mes);

        if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
            return res.status(400).json({ error: 'Parâmetros inválidos' });
        }

        // Verifica saúde do banco
        if (!(await checkDatabaseHealth())) {
            return res.status(503).json({ error: 'Serviço temporariamente indisponível' });
        }
        console.log(`Consultando relatório para o ano: ${ano}, mês: ${mes}`);
        const request = pool.request();
        // Usar parâmetros para evitar SQL injection
        request.input('year', sql.Int, year);
        request.input('month', sql.Int, month);

        const result = await request.query(`
    WITH CTE AS (
        SELECT 
            UPPER(ROTINA) ROTINA, EMPRESA, FILIAL, UPPER(FORNECEDOR) FORNECEDOR, DATA_ARQUIVO, HORA_ARQUIVO,
            ROW_NUMBER() OVER (
                PARTITION BY EMPRESA, FILIAL, FORNECEDOR, CONVERT(DATE, DATA_ARQUIVO)
                ORDER BY DATA_ARQUIVO DESC, HORA_ARQUIVO DESC
            ) AS RN
        FROM 
            comunicador.dbo.INTEGRACAO_FORNECEDORES
        WHERE 
        YEAR(DATA_ARQUIVO) = @year
        AND MONTH(DATA_ARQUIVO) = @month
      )
        SELECT 
            FORNECEDOR,ROTINA, EMPRESA, FILIAL, DATA_ARQUIVO, HORA_ARQUIVO
        FROM 
            CTE
        WHERE 
            RN = 1
        ORDER BY DATA_ARQUIVO DESC, HORA_ARQUIVO DESC

    `);
        res.json({
            metadata: {
                count: result.recordset.length,
                year,
                month
            },
            data: result.recordset
        });

    } catch (error) {
        console.error('Erro na consulta:', error);
        res.status(500).json({
            error: 'Erro interno no servidor',
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

module.exports = router;