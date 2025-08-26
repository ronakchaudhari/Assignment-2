const express = require("express");
const path = require("path");
const { body, validationResult } = require("express-validator");
const multer = require("multer");
const fs = require("fs");

const app = express();

// EJS setup
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// Multer setup for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "public/uploads/");
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// Routes
app.get("/", (req, res) => {
    res.render("form", { errors: {}, old: {} });
});

app.post(
    "/register",
    upload.fields([
        { name: "profilePic", maxCount: 1 },
        { name: "otherPics", maxCount: 5 }
    ]),
    [
        body("username").notEmpty().withMessage("Username is required"),
        body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 chars"),
        body("confirmPassword").custom((value, { req }) => {
            if (value !== req.body.password) throw new Error("Passwords do not match");
            return true;
        }),
        body("email").isEmail().withMessage("Enter a valid email"),
        body("gender").notEmpty().withMessage("Select a gender"),
        body("hobbies").notEmpty().withMessage("Select at least one hobby")
    ],
    (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.render("form", { errors: errors.mapped(), old: req.body });
        }

        // Prepare user data
        const userData = {
            username: req.body.username,
            email: req.body.email,
            gender: req.body.gender,
            hobbies: Array.isArray(req.body.hobbies) ? req.body.hobbies.join(", ") : req.body.hobbies,
            profilePic: req.files["profilePic"] ? req.files["profilePic"][0].filename : null,
            otherPics: req.files["otherPics"] ? req.files["otherPics"].map(f => f.filename) : []
        };

        // Save data to file for download
        const filePath = path.join(__dirname, "public", "uploads", `${userData.username}.txt`);
        fs.writeFileSync(filePath, JSON.stringify(userData, null, 2));

        res.render("result", { user: userData });
    }
);

// Download route
app.get("/download/:username", (req, res) => {
    const filePath = path.join(__dirname, "public", "uploads", `${req.params.username}.txt`);
    if (fs.existsSync(filePath)) {
        res.download(filePath);
    } else {
        res.status(404).send("File not found");
    }
});

app.listen(3000, () => console.log("Server running at http://localhost:3000"));
