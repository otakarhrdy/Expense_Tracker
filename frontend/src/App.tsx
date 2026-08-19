import React, { useState, useEffect } from "react";
import { Trash2, TrendingUp, TrendingDown, Wallet } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface Transaction {
  id: number;
  title: string;
  amount: number;
  category: string;
  createdAt: string;
}

const COLORS = [
  "#38bdf8",
  "#818cf8",
  "#c084fc",
  "#f472b6",
  "#34d399",
  "#fbbf24",
];

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Jídlo");
  const [type, setType] = useState<"expense" | "income">("expense");

  const API_URL = "http://localhost:5000/api/transactions";

  // Načtení dat z backendu
  const fetchTransactions = async () => {
    try {
      const res = await fetch(API_URL);
      const data = await res.json();
      setTransactions(data);
    } catch (err) {
      console.error("Chyba při komunikaci s API:", err);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  // Odeslání nové transakce
  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !amount) return;

    const parsedAmount =
      Math.abs(parseFloat(amount)) * (type === "expense" ? -1 : 1);

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          amount: parsedAmount,
          category,
        }),
      });

      if (res.ok) {
        setTitle("");
        setAmount("");
        fetchTransactions();
      }
    } catch (err) {
      console.error("Chyba při ukládání:", err);
    }
  };

  // Smazání transakce
  const handleDelete = async (id: number) => {
    try {
      await fetch(`${API_URL}/${id}`, { method: "DELETE" });
      setTransactions(transactions.filter((t) => t.id !== id));
    } catch (err) {
      console.error("Chyba při mazání:", err);
    }
  };

  // Souhrnné statistiky
  const totalBalance = transactions.reduce((acc, t) => acc + t.amount, 0);
  const totalIncome = transactions
    .filter((t) => t.amount > 0)
    .reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.amount < 0)
    .reduce((acc, t) => acc + Math.abs(t.amount), 0);

  // Data pro koláčový graf výdajů
  const categoryData = transactions
    .filter((t) => t.amount < 0)
    .reduce((acc: { name: string; value: number }[], t) => {
      const existing = acc.find((item) => item.name === t.category);
      if (existing) {
        existing.value += Math.abs(t.amount);
      } else {
        acc.push({ name: t.category, value: Math.abs(t.amount) });
      }
      return acc;
    }, []);

  return (
    <div className="container">
      <header className="header">
        <h1>Sledovač Výdajů & Rozpočtu</h1>
      </header>

      {/* Karty s přehledem */}
      <section className="stats-grid">
        <div className="card">
          <h3>
            <Wallet size={16} /> Aktuální zůstatek
          </h3>
          <p style={{ color: totalBalance >= 0 ? "#38bdf8" : "#ef4444" }}>
            {totalBalance.toLocaleString("cs-CZ")} Kč
          </p>
        </div>
        <div className="card">
          <h3>
            <TrendingUp size={16} /> Příjmy celkem
          </h3>
          <p style={{ color: "#22c55e" }}>
            +{totalIncome.toLocaleString("cs-CZ")} Kč
          </p>
        </div>
        <div className="card">
          <h3>
            <TrendingDown size={16} /> Výdaje celkem
          </h3>
          <p style={{ color: "#ef4444" }}>
            -{totalExpense.toLocaleString("cs-CZ")} Kč
          </p>
        </div>
      </section>

      <div className="grid-2">
        {/* Formulář */}
        <div className="card">
          <h2>Přidat transakci</h2>
          <form
            onSubmit={handleAddTransaction}
            className="form-group"
            style={{ marginTop: "1rem" }}
          >
            <input
              type="text"
              placeholder="Název (např. Nákup, Výplata)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <input
              type="number"
              step="0.01"
              placeholder="Částka (Kč)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value as "expense" | "income")}
            >
              <option value="expense">Výdaj (-)</option>
              <option value="income">Příjem (+)</option>
            </select>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="Jídlo">Jídlo & Potraviny</option>
              <option value="Bydlení">Bydlení & Energie</option>
              <option value="Doprava">Doprava</option>
              <option value="Zábava">Zábava & Volný čas</option>
              <option value="Mzda">Mzda & Příjmy</option>
              <option value="Ostatní">Ostatní</option>
            </select>
            <button type="submit" className="btn-primary">
              Uložit záznam
            </button>
          </form>

          {/* Graf výdajů podle kategorií */}
          {categoryData.length > 0 && (
            <div style={{ height: 200, marginTop: "1.5rem" }}>
              <h3 style={{ textAlign: "center", marginBottom: "0.5rem" }}>
                Rozložení výdajů
              </h3>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={65}
                  >
                    {categoryData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) =>
                      `${Number(value).toLocaleString("cs-CZ")} Kč`
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Historie transakcí */}
        <div className="card">
          <h2>Historie záznamů</h2>
          <div className="tx-list">
            {transactions.length === 0 ? (
              <p
                style={{
                  color: "#64748b",
                  textAlign: "center",
                  marginTop: "2rem",
                }}
              >
                Zatím nemáte žádné uložené záznamy.
              </p>
            ) : (
              transactions.map((tx) => (
                <div
                  key={tx.id}
                  className={`tx-item ${tx.amount > 0 ? "income" : "expense"}`}
                >
                  <div>
                    <strong>{tx.title}</strong>
                    <div style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                      {tx.category} •{" "}
                      {new Date(tx.createdAt).toLocaleDateString("cs-CZ")}
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "1rem",
                    }}
                  >
                    <span style={{ fontWeight: "bold" }}>
                      {tx.amount > 0 ? "+" : ""}
                      {tx.amount.toLocaleString("cs-CZ")} Kč
                    </span>
                    <button
                      onClick={() => handleDelete(tx.id)}
                      className="btn-delete"
                      title="Smazat"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
