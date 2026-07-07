const { Router } = require('express');
const { requireAdmin } = require('../middleware/auth');
const { deactivateUser, exportUsers } = require('../handlers/admin');

const router = Router();

router.post('/users/:id/deactivate', requireAdmin, deactivateUser);
router.get('/export', requireAdmin, exportUsers);

module.exports = router;
