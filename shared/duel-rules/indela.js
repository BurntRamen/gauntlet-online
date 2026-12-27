const { factionMechanicId } = require("./effectRegistry");
"use strict";

const isIndela = (player) => factionMechanicId(player) === "indela";
const general = (player) => player?.faction?.general?.id;
const usesLegacyOmens = (game) => game?.rulesVersion === "gauntlet-duel-v11";
const cardValue = (card) => {
  if (card?.rank === "A" || card?.value === "A") return 14;
  if (card?.rank === "K" || card?.value === "K") return 13;
  if (card?.rank === "Q" || card?.value === "Q") return 12;
  if (card?.rank === "J" || card?.value === "J") return 11;
  return Number(card?.value) || 0;
};

function revealOmens(game, playerNumber, events, event) {
  const player = game?.players?.[playerNumber];
  if (!isIndela(player) || !player.deck.length) return;
  const triggers = general(player) === "ramar" ? 2 : 1;
  const card = player.deck[player.deck.length - 1];
  const value = cardValue(card);
  const parity = value % 2 === 0 ? "even" : "odd";
  player.turnData.indelaRevealedValues = Array(triggers).fill(value);
  const legacy = usesLegacyOmens(game);
  const reduction = legacy || value >= 9 ? triggers : 1;
  const tax = legacy ? triggers : 1;
  player.turnData.indelaOwnReduction = parity === "odd" ? reduction : 0;
  player.turnData.indelaOpponentTax = parity === "even" ? tax : 0;
  events.push(event(game, "indela.omenRevealed", {
    player: Number(playerNumber), card: { ...card }, value, parity, triggers,
    sources: triggers === 2 ? ["Katel", "Ramar"] : ["Katel"]
  }));
}

function paymentAdjustment(game, playerNumber) {
  const player = game?.players?.[playerNumber];
  const opponent = game?.players?.[Number(playerNumber) === 1 ? 2 : 1];
  const omenReduction = isIndela(player) ? Number(player.turnData.indelaOwnReduction || 0) : 0;
  const reduction = !usesLegacyOmens(game) && player?.turnData?.attacksDeclaredThisTurn
    ? Math.min(1, omenReduction) : omenReduction;
  const tax = isIndela(opponent) ? Number(opponent.turnData.indelaOpponentTax || 0) : 0;
  return { amount: tax - reduction, reduction, tax };
}

function playBonus(game, playerNumber, card) {
  const player = game.players[playerNumber];
  const legacy = usesLegacyOmens(game);
  if (!isIndela(player) || (!legacy && player.turnData.indelaKashiUsed)) return { bonus: 0, notes: [] };
  const revealed = player.turnData.indelaRevealedValues || [];
  const cardParity = cardValue(card) % 2;
  const oppositeRevealed = revealed.some((value) => Number(value) % 2 !== cardParity);
  if (!oppositeRevealed) return { bonus: 0, notes: [] };
  if (!legacy) player.turnData.indelaKashiUsed = true;
  return { bonus: 1, notes: ["Kashi +1"] };
}

module.exports = { paymentAdjustment, playBonus, revealOmens };
