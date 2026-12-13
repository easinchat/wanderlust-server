const express = require("express");
const dotenv = require("dotenv");
const app = express();
const cors = require("cors");
const { MongoClient, ObjectId } = require("mongodb");
const { createRemoteJWKSet, jwtVerify } = require("jose-cjs");
dotenv.config();

const port = process.env.PORT;

// middleware
app.use(cors());
app.use(express.json());

const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri);

// NEW Concept jwt and authorization
const JWKS = createRemoteJWKSet(
  new URL(`${process.env.CLIENT_URL}/api/auth/jwks`),
);

const verifyToken = async (req, res, next) => {
  const authHeader = req?.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const token = authHeader.split(" ")[1];
  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const { payload } = await jwtVerify(token, JWKS);
    next();
    console.log(payload);
  } catch (error) {
    return res.status(401).json({ message: "Forbidden" });
  }
};

//////

async function run() {
  try {
    // await client.connect();
    const db = client.db("wanderlust");
    const myColl = db.collection("destinations");
    const bookingColl = db.collection("bookNow");

    app.get("/destination", async (req, res) => {
      const result = await myColl.find().toArray();
      res.json(result);
    });

    app.get("/destination/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await myColl.findOne(query);
      res.json(result);
    });

    app.post("/destination", verifyToken, async (req, res) => {
      const desData = req.body;
      console.log(desData);
      const result = await myColl.insertOne(desData);
      res.json(result);
    });

    app.patch("/destination/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const updatedData = req.body;
      console.log("after updatedData", updatedData);

      const result = await myColl.updateOne(query, { $set: updatedData });
      res.json(result);
    });

    app.delete("/destination/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await myColl.deleteOne(query);
      console.log(result);
      res.json(result);
    });

    ////////////////new Collecton//////////////

    app.post("/booking", verifyToken, async (req, res) => {
      const bookingData = req.body;
      const result = await bookingColl.insertOne(bookingData);
      res.json(result);
    });

    app.get("/booking/:userId", verifyToken, async (req, res) => {
      const id = req.params.userId;
      const query = { userId: id };
      const result = await bookingColl.find(query).toArray();
      console.log(result);
      res.json(result);
    });

    app.delete("/booking/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await bookingColl.deleteOne(query);
      console.log(result);
      res.json(result);
    });

    // await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!",
    );
  } finally {
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
