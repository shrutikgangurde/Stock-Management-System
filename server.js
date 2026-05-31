const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");

const { Low } = require("lowdb");
const { JSONFile } = require("lowdb/node");

const app = express();               //  Express App Create

const adapter = new JSONFile("db.json");   //Database Create

const db = new Low(adapter, {
    users: [],
    stocks: []
});

async function loadDB() {              //  db.json मधला Data Memory मध्ये Load करतो.
    await db.read();
}

loadDB();            //  Application सुरू होताना Database Read करतो.

app.use(express.json());  

app.use(express.urlencoded({
    extended: true                //  HTML Form मधून आलेला Data Read करण्यासाठी.
}));                             

app.use(express.static("public"));      //  public Folder मधल्या Files Browser ला Serve करतो.

app.use(session({
    secret: "secretkey",
    resave: false,
    saveUninitialized: false
}));


// REGISTER
app.post("/register", async (req, res) => {

    await db.read();

    const { name, email, password, role } = req.body;

    const hashedPassword =
        await bcrypt.hash(password, 10);

    const user = {
        id: Date.now(),
        name,
        email,
        password: hashedPassword,
        role
    };

    db.data.users.push(user);

    await db.write();

    res.send("Registration Success");
});

// LOGIN
app.post("/login", async (req, res) => {

    await db.read();

    const { email, password } = req.body;

    const user = db.data.users.find(
        u => u.email === email
    );

    if (!user) {
        return res.send("User Not Found");
    }

    const match = await bcrypt.compare(
        password,
        user.password
    );

    if (!match) {
        return res.send("Wrong Password");
    }

    req.session.user = user;

    if (user.role === "admin") {
        res.redirect("/admin.html");
    } else {
        res.redirect("/dashboard.html");
    }
});

// ADD STOCK
app.post("/add-stock", async (req, res) => {

    await db.read();

    const { product, quantity, price } = req.body;

    const stock = {
        id: Date.now(),
        product,
        quantity,
        price
    };

    db.data.stocks.push(stock);

    await db.write();

    res.send("Stock Added");
});

// GET STOCKS
app.get("/stocks", async (req, res) => {

    await db.read();

    res.json(db.data.stocks);
});

// DELETE STOCK
app.delete("/delete-stock/:id",
async (req, res) => {

    await db.read();

    const id = Number(req.params.id);

    db.data.stocks =
        db.data.stocks.filter(
            stock => stock.id !== id
        );

    await db.write();

    res.send("Deleted");
});

// UPDATE STOCK
app.put("/update-stock/:id",
async (req, res) => {

    await db.read();

    const id = Number(req.params.id);

    const stock =
        db.data.stocks.find(
            s => s.id === id
        );

    if (stock) {

        stock.product = req.body.product;
        stock.quantity = req.body.quantity;
        stock.price = req.body.price;

        await db.write();

        res.send("Updated");
    }
});

app.listen(3000, () => {
    console.log("Server Running");
});