import React, { useState } from "react";

const initialParties = [
  {
    name: "National",
    vote: 38.06,
    electorates: 43,
    color: "#003366",
  },
  {
    name: "Labour",
    vote: 26.91,
    electorates: 17,
    color: "#D71920",
  },
  {
    name: "Green",
    vote: 11.6,
    electorates: 3,
    color: "#1B9E77",
  },
  {
    name: "ACT",
    vote: 8.64,
    electorates: 2,
    color: "#FFD700",
  },
  {
    name: "NZ First",
    vote: 6.08,
    electorates: 0,
    color: "#004F9F",
  },
  {
    name: "Te Pāti Māori",
    vote: 3.08,
    electorates: 6,
    color: "#000000",
  },
];

const totalSeats = 120;
const threshold = 5;
const maxElectorates = 72;

function CoalitionTag({ coalition }) {
  const leaningColors = {
    Left: "#2E8B57",
    Right: "#8B0000",
  };

  return (
    <div
      style={{
        border: "1px solid #ccc",
        borderRadius: 12,
        padding: "8px 12px",
        marginBottom: 8,
        backgroundColor: "#f9f9f9",
        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
      }}
    >
      <div style={{ marginBottom: 6 }}>
        <b>Seats:</b> {coalition.seats}
      </div>
      <div style={{ marginBottom: 6 }}>
        <b>Parties:</b>{" "}
        {coalition.parties.map((p, i) => (
          <span
            key={i}
            style={{
              color: "#fff",
              backgroundColor:
                initialParties.find((ip) => ip.name === p)?.color || "#777",
              padding: "3px 8px",
              borderRadius: 10,
              marginRight: 6,
              fontSize: 14,
              fontWeight: "bold",
              display: "inline-block",
            }}
          >
            {p}
          </span>
        ))}
      </div>
      <div>
        {coalition.leanings.map((l, i) => (
          <span
            key={i}
            style={{
              color: "#fff",
              padding: "3px 8px",
              borderRadius: 10,
              marginRight: 6,
              fontSize: 13,
              fontWeight: "600",
            }}
          >
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function UnderstandingMMP() {
  const [parties, setParties] = useState(initialParties);
  const [results, setResults] = useState(null);
  const [newParty, setNewParty] = useState({
    name: "",
    vote: 0,
    electorates: 0,
    color: "#777777",
    leaning: "Independent",
  });

  const totalVotePercent = parties.reduce((sum, p) => sum + p.vote, 0);
  const totalElectoratesUsed = parties.reduce(
    (sum, p) => sum + p.electorates,
    0
  );

  function getAllCoalitions(partiesWithSeats) {
    const results = [];
    const n = partiesWithSeats.length;

    for (let i = 1; i < 1 << n; i++) {
      const coalition = [];
      let seatSum = 0;
      let leanings = new Set();

      for (let j = 0; j < n; j++) {
        if (i & (1 << j)) {
          coalition.push(partiesWithSeats[j]);
          seatSum += partiesWithSeats[j].finalSeats;
          leanings.add(partiesWithSeats[j].leaning);
        }
      }

      const names = coalition.map((p) => p.name);

      if (names.includes("National") && names.includes("Labour")) continue;
      if (names.includes("National") && names.includes("Green")) continue;
      if (names.includes("National") && names.includes("Te Pāti Māori"))
        continue;

      if (seatSum >= Math.ceil(totalSeats / 2)) {
        results.push({
          parties: names,
          seats: seatSum,
          leanings: Array.from(leanings).sort(),
        });
      }
    }
    return results;
  }

  function runSimulation() {
    const totalElectorates = parties.reduce((sum, p) => sum + p.electorates, 0);
    let scaledParties = [...parties];
    let scalingNote = "";

    if (totalElectorates > maxElectorates) {
      const scaleFactor = maxElectorates / totalElectorates;
      scalingNote = `Electorate seats were scaled down proportionally to fit the 72-seat maximum.`;
      scaledParties = parties.map((p) => ({
        ...p,
        electorates: Math.round(p.electorates * scaleFactor),
      }));
    }

    const qualified = scaledParties.filter(
      (p) => p.vote >= threshold || p.electorates > 0
    );
    const totalValidVotes = qualified.reduce((sum, p) => sum + p.vote, 0);
    let extraSeats = 0;

    const computed = qualified.map((p) => {
      const voteShare = p.vote / totalValidVotes;
      const proportionalSeats = Math.round(voteShare * totalSeats);
      const overhang =
        p.electorates > proportionalSeats
          ? p.electorates - proportionalSeats
          : 0;
      if (overhang > 0) extraSeats += overhang;
      return {
        ...p,
        voteShare,
        proportionalSeats,
        finalSeats: Math.max(p.electorates, proportionalSeats),
        overhang,
      };
    });

    const allCoalitions = getAllCoalitions(computed);

    setResults({
      parties: computed,
      totalParliament: totalSeats + extraSeats,
      scalingNote,
      coalitions: allCoalitions,
    });
  }

  function updateParty(index, field, value) {
    const newParties = [...parties];
    let num =
      field === "name" ? value : Math.max(0, Math.min(100, Number(value)));

    if (field === "vote") {
      const tempTotal = totalVotePercent - newParties[index].vote + num;
      if (tempTotal > 100) return;
    }

    if (field === "electorates") {
      const tempTotal =
        totalElectoratesUsed - newParties[index].electorates + num;
      if (tempTotal > maxElectorates) return;
    }

    newParties[index][field] = num;
    setParties(newParties);
  }

  function addCustomParty() {
    if (!newParty.name.trim()) return;

    if (totalVotePercent + newParty.vote > 100) return;
    if (totalElectoratesUsed + newParty.electorates > maxElectorates) return;

    setParties([...parties, { ...newParty }]);
    setNewParty({
      name: "",
      vote: 0,
      electorates: 0,
      color: "#777777",
      leaning: "Independent",
    });
  }

  return (
    <div
      style={{
        maxWidth: 700,
        margin: "auto",
        fontFamily: "Arial",
        padding: 20,
        backgroundColor: "#f0f4f8",
        borderRadius: 12,
        boxShadow: "0 0 10px rgba(0,0,0,0.1)",
      }}
    >
      <h1 style={{ textAlign: "center", fontSize: "2.4em", marginBottom: 12 }}>
        🗳️ Understanding MMP
      </h1>

      <p>
        This simulator helps you understand how{" "}
        <b>Mixed Member Proportional (MMP)</b> voting works in New Zealand.
      </p>

      <ul>
        <li>
          <b>2 votes:</b> one for a party, one for your MP
        </li>
        <li>
          <b>Party vote</b> determines overall seats
        </li>
        <li>
          <b>Electorate wins</b> guarantee a seat (max 72 total)
        </li>
        <li>
          <b>5% threshold</b> or 1 electorate win to enter Parliament
        </li>
      </ul>

      <h2>Step 1: Set Party Votes and Electorate Wins</h2>
      <p style={{ fontStyle: "italic" }}>
        Total Party Vote: {totalVotePercent.toFixed(1)}% | Total Electorates:{" "}
        {totalElectoratesUsed}/72
      </p>

      {parties.map((party, i) => (
        <div
          key={i}
          style={{
            marginBottom: 16,
            padding: 12,
            border: `2px solid ${party.color}`,
            borderRadius: 6,
            backgroundColor: party.color + "22",
          }}
        >
          <label style={{ fontWeight: "bold", fontSize: 18 }}>
            {party.name}
          </label>
          <div>
            Party Vote %:{" "}
            <input
              type="number"
              min={0}
              max={100}
              value={party.vote}
              onFocus={(e) => e.target.value === "0" && (e.target.value = "")}
              onBlur={(e) => e.target.value === "" && updateParty(i, "vote", 0)}
              onChange={(e) => updateParty(i, "vote", e.target.value)}
              style={{ width: 80, fontSize: 16, marginRight: 20 }}
              disabled={totalVotePercent >= 100 && party.vote === 0}
            />
            Electorates Won:{" "}
            <input
              type="number"
              min={0}
              max={100}
              value={party.electorates}
              onFocus={(e) => e.target.value === "0" && (e.target.value = "")}
              onBlur={(e) =>
                e.target.value === "" && updateParty(i, "electorates", 0)
              }
              onChange={(e) => updateParty(i, "electorates", e.target.value)}
              style={{ width: 80, fontSize: 16 }}
              disabled={
                totalElectoratesUsed >= maxElectorates &&
                party.electorates === 0
              }
            />
          </div>
        </div>
      ))}

      <h3>Add a custom party</h3>
      <div
        style={{
          marginBottom: 16,
          padding: 12,
          border: `2px solid ${newParty.color}`,
          borderRadius: 6,
          backgroundColor: newParty.color + "22",
        }}
      >
        <input
          type="text"
          placeholder="Party Name"
          value={newParty.name}
          onChange={(e) => setNewParty({ ...newParty, name: e.target.value })}
          style={{ width: "100%", fontSize: 16, marginBottom: 8 }}
        />
        <div>
          Party Vote %:{" "}
          <input
            type="number"
            min={0}
            max={100}
            value={newParty.vote}
            onChange={(e) =>
              setNewParty({
                ...newParty,
                vote: Math.max(0, Math.min(100, Number(e.target.value))),
              })
            }
            style={{ width: 80, fontSize: 16, marginRight: 20 }}
          />
          Electorates Won:{" "}
          <input
            type="number"
            min={0}
            max={maxElectorates}
            value={newParty.electorates}
            onChange={(e) =>
              setNewParty({
                ...newParty,
                electorates: Math.max(
                  0,
                  Math.min(maxElectorates, Number(e.target.value))
                ),
              })
            }
            style={{ width: 80, fontSize: 16 }}
          />
        </div>
        <div style={{ marginTop: 8 }}>
          <label>
            Color:{" "}
            <input
              type="color"
              value={newParty.color}
              onChange={(e) =>
                setNewParty({ ...newParty, color: e.target.value })
              }
            />
          </label>
        </div>
        <div style={{ marginTop: 8 }}>
          <label>
            Leaning:{" "}
            <select
              value={newParty.leaning}
              onChange={(e) =>
                setNewParty({ ...newParty, leaning: e.target.value })
              }
            >
              <option value="Left">Left</option>
              <option value="Right">Right</option>
              <option value="Independent">Independent</option>
            </select>
          </label>
        </div>
        <button
          onClick={addCustomParty}
          style={{ marginTop: 10, padding: "6px 12px", fontSize: 16 }}
          disabled={
            !newParty.name.trim() ||
            totalVotePercent + newParty.vote > 100 ||
            totalElectoratesUsed + newParty.electorates > maxElectorates
          }
        >
          Add Party
        </button>
      </div>

      <button
        onClick={runSimulation}
        style={{
          marginTop: 20,
          padding: "10px 20px",
          fontSize: 18,
          backgroundColor: "#007BFF",
          color: "#fff",
          border: "none",
          borderRadius: 6,
          cursor: "pointer",
          boxShadow: "0 4px 10px rgba(0,123,255,0.3)",
        }}
      >
        Run Simulation
      </button>

      {results && (
        <div style={{ marginTop: 30 }}>
          <h2>Results</h2>
          {results.scalingNote && (
            <p style={{ fontStyle: "italic", color: "#666" }}>
              {results.scalingNote}
            </p>
          )}
          <p style={{ fontWeight: "bold", fontSize: 18 }}>
            <p>
              Total seats in Parliament (including overhangs):{" "}
              {results.totalParliament}
            </p>
            <p>
              <strong>📌 What is an overhang?</strong>
            </p>

            <p style={{ fontSize: "0.9rem" }}>
              {" "}
              An <em>overhang</em> happens when a party wins more{" "}
              <strong>electorate seats</strong> than the number of seats they
              are entitled to from their <strong>party vote</strong>. These
              extra seats are added to Parliament, increasing the total number
              of MPs.
            </p>
          </p>
          {/* Bar Chart for seats */}
          <div style={{ marginTop: 16 }}>
            <h3>Party Seat Distribution</h3>
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: 10,
                height: 150,
                borderLeft: "2px solid #333",
                borderBottom: "2px solid #333",
                paddingLeft: 8,
                paddingBottom: 8,
                backgroundColor: "#fff",
                borderRadius: 8,
                boxShadow: "inset 0 0 6px #ccc",
              }}
            >
              {results.parties.map((p, i) => {
                const barHeight =
                  (p.finalSeats / results.totalParliament) * 140;
                return (
                  <div
                    key={i}
                    style={{ textAlign: "center", width: 50, fontSize: 12 }}
                  >
                    <div
                      title={`${p.name}: ${p.finalSeats} seats`}
                      style={{
                        height: barHeight,
                        backgroundColor: p.color,
                        borderRadius: 4,
                        transition: "height 0.3s ease",
                        boxShadow: `0 0 8px ${p.color}aa`,
                        marginBottom: 6,
                      }}
                    ></div>
                    <div style={{ fontWeight: "bold", color: "#333" }}>
                      {p.finalSeats}
                    </div>
                    <div>{p.name}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Coalition Results */}
          <h3 style={{ marginTop: 30 }}>
            All Possible Coalitions with Majority <br />
            <small style={{ color: "#666", fontWeight: "normal" }}></small>
          </h3>

          {results.coalitions.length > 0 ? (
            <div
              style={{
                maxHeight: 300,
                overflowY: "auto",
                paddingRight: 12,
              }}
            >
              {results.coalitions.map((coalition, i) => (
                <CoalitionTag key={i} coalition={coalition} />
              ))}
            </div>
          ) : (
            <p>No coalitions possible with majority under these rules.</p>
          )}
        </div>
      )}
    </div>
  );
}
