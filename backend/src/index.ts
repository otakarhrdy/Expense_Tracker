import express from "express";
import type { Request, Response } from "express";
import cors from "cors";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// --- Zod Schéma (Validace dat z formuláře) ---
const TransactionSchema = z.object({
  title: z.string().min(1, "Název nesmí být prázdný"),
  amount: z.number().refine((val) => val !== 0, "Částka nemůže být nula"),
  category: z.string().min(1, "Kategorie je povinná"),
});

// --- REST API Endpointy ---

// GET: Získat všechny transakce
app.get("/api/transactions", async (_req: Request, res: Response) => {
  try {
    const transactions = await prisma.transaction.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });
    return res.json(transactions);
  } catch (error) {
    console.error("Chyba při čtení:", error);
    return res.status(500).json({ error: "Chyba při načítání transakcí" });
  }
});

// POST: Vytvořit novou transakci
app.post("/api/transactions", async (req: Request, res: Response) => {
  const parseResult = TransactionSchema.safeParse(req.body);

  if (!parseResult.success) {
    return res.status(400).json({ errors: parseResult.error.issues });
  }

  const { title, amount, category } = parseResult.data;

  try {
    const newTx = await prisma.transaction.create({
      data: {
        title,
        amount,
        category,
      },
    });
    return res.status(201).json(newTx);
  } catch (error) {
    console.error("Chyba při ukládání:", error);
    return res.status(500).json({ error: "Chyba při ukládání transakce" });
  }
});

// DELETE: Smazat transakci
app.delete("/api/transactions/:id", async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  if (isNaN(id)) {
    return res.status(400).json({ error: "Neplatné ID" });
  }

  try {
    await prisma.transaction.delete({
      where: { id },
    });
    return res.json({ message: "Transakce byla úspěšně smazána" });
  } catch (error) {
    console.error("Chyba při mazání:", error);
    return res.status(500).json({ error: "Chyba při mazání transakce" });
  }
});

// Spuštění serveru
app.listen(PORT, () => {
  console.log(`Server běží na http://localhost:${PORT}`);
});
