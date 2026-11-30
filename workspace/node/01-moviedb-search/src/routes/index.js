const { Router } = require("express");
const movies = require("../controllers/movies");

const router = Router();

router.get("/movies/search", movies.search);
router.get("/movies/advanced-search", movies.advanced);

module.exports = router;
