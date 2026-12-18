import { Router } from 'express';
import * as home from './home.controller.js';

const router = Router();

router.get('/health', home.health);
router.get('/home', home.home);
router.get('/meta', home.meta);

export default router;
