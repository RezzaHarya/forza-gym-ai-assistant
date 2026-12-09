const equipmentService = require("../services/equipment.service");
async function list(req, res, next) { try { const data = await equipmentService.listEquipments(); res.json({ status: "success", data, meta: { total: data.length } }); } catch (error) { next(error); } }
async function create(req, res, next) { try { const data = await equipmentService.createEquipment(req.body); res.status(201).json({ status: "success", message: "Alat berhasil ditambahkan.", data }); } catch (error) { next(error); } }
async function update(req, res, next) { try { const data = await equipmentService.updateEquipment(req.params.id, req.body); res.json({ status: "success", message: "Alat berhasil diperbarui.", data }); } catch (error) { next(error); } }
async function remove(req, res, next) { try { const data = await equipmentService.deleteEquipment(req.params.id); res.json({ status: "success", message: "Alat berhasil dihapus.", data }); } catch (error) { next(error); } }
module.exports = { list, create, update, remove };
