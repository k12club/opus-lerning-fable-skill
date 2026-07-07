const { Router } = require('express');
const { validateBody } = require('../middleware/validate');
const { createUser, getUser, listUsers } = require('../handlers/users');

const router = Router();

router.post('/', validateBody('email'), createUser);
router.get('/', listUsers);
router.get('/:id', getUser);

module.exports = router;
