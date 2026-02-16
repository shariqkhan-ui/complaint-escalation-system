const { Router } = require('express');
const Joi = require('joi');
const validate = require('../middleware/validate');
const { login } = require('../controllers/auth.controller');

const router = Router();

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

router.post('/login', validate(loginSchema), login);

module.exports = router;
