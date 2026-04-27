'use strict';

const { Contract } = require('fabric-contract-api');
const crypto = require('crypto');

class UTContract extends Contract {

    generateHash(data) {
        return crypto.createHash('sha256').update(data).digest('hex');
    }

    async submitInspection(ctx, recordId, equipment, location, year, thickness, corrosionRate, inspector) {

        const record = {
            recordId,
            equipment,
            location,
            year,
            thickness,
            corrosionRate,
            inspector
        };

        const hash = this.generateHash(JSON.stringify(record));

        const blockchainData = {
            recordId,
            hash,
            timestamp: new Date().toISOString()
        };

        await ctx.stub.putState(recordId, Buffer.from(JSON.stringify(blockchainData)));

        return JSON.stringify(blockchainData);
    }

    async verifyInspection(ctx, recordId, equipment, location, year, thickness, corrosionRate, inspector) {

        const record = {
            recordId,
            equipment,
            location,
            year,
            thickness,
            corrosionRate,
            inspector
        };

        const inputHash = this.generateHash(JSON.stringify(record));

        const storedDataBytes = await ctx.stub.getState(recordId);

        if (!storedDataBytes || storedDataBytes.length === 0) {
            throw new Error('Record not found');
        }

        const storedData = JSON.parse(storedDataBytes.toString());

        if (storedData.hash === inputHash) {
            return "Data is VALID (No Tampering)";
        } else {
            return "Data is TAMPERED";
        }
    }

    async readRecord(ctx, recordId) {
        const data = await ctx.stub.getState(recordId);

        if (!data || data.length === 0) {
            throw new Error('Record does not exist');
        }

        return data.toString();
    }

    async getHistory(ctx, recordId) {
        const iterator = await ctx.stub.getHistoryForKey(recordId);
        const results = [];

        while (true) {
            const res = await iterator.next();

            if (res.value) {
                results.push(res.value.toString('utf8'));
            }

            if (res.done) {
                await iterator.close();
                return JSON.stringify(results);
            }
        }
    }
}

module.exports = UTContract;