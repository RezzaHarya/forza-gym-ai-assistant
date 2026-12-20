const adminService = require("../services/admin.service");

async function list(req, res, next) { try { const admins = await adminService.listAdmins(); res.json({ status: "success", data: admins, meta: { total: admins.length } }); } catch (error) { next(error); } }
async function create(req, res, next) { try { const admin = await adminService.createAdmin(req.body); res.status(201).json({ status: "success", message: "Akun admin berhasil dibuat.", data: admin }); } catch (error) { next(error); } }
async function update(req, res, next) { try { const admin = await adminService.updateAdmin(req.params.id, req.body); res.json({ status: "success", message: "Akun admin berhasil diperbarui.", data: admin }); } catch (error) { next(error); } }
async function remove(req, res, next) { try { await adminService.deleteAdmin(req.params.id, req.admin.id); res.json({ status: "success", message: "Akun admin berhasil dihapus." }); } catch (error) { next(error); } }
module.exports = { list, create, update, remove };
