export function localTime(value, zone) {
  if (!value || !zone) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: zone,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}
export function toUtc(local, zone) {
  if (!local || !zone)
    throw new Error("Thiếu múi giờ sân bay trong CT_Airports.");
  const target = new Date(local + ":00Z").getTime();
  let guess = target;
  for (let i = 0; i < 3; i++) {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", {
        timeZone: zone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      })
        .formatToParts(new Date(guess))
        .map((p) => [p.type, p.value]),
    );
    const shown = Date.UTC(
      +parts.year,
      +parts.month - 1,
      +parts.day,
      +parts.hour,
      +parts.minute,
      +parts.second,
    );
    guess += target - shown;
  }
  return new Date(guess).toISOString();
}
import { calculateFormula, chargeDays, initialFormula } from "./price.js";
export function routeRate(product, origin, destination, rates) {
  return rates.find(
    (x) =>
      x.Product === product &&
      x.Origin?.toUpperCase() === origin.toUpperCase() &&
      x.Destination?.toUpperCase() === destination.toUpperCase(),
  );
}
export function quoteObcDetails(input, policies, settings, formula = initialFormula("OBC")) {
  const usesBaggage = formula.blocks?.some((block) => block.type === "lookup" && block.table === "BaggagePolicy")
    || formula.rows?.some((row) => row.tokens.some((tile) => tile.type === "input" && ["excess", "excessKg", "excessRate"].includes(tile.key)));
  const rejected = [];
  const options = input.flights
    .map((flight, index) => {
      let reason = "";
      if (new Date(flight.arrival) <= new Date(flight.departure)) reason = "Giờ đến không sau giờ bay";
      else if (input.readyUtc && new Date(flight.departure) < new Date(input.readyUtc))
        reason = "Bay trước giờ hàng sẵn sàng";
      else if (input.deadlineUtc && new Date(flight.arrival) > new Date(input.deadlineUtc))
        reason = "Đến sau deadline giao";
      const transit = Number(flight.transitHours || 0);
      const minTransit = settings(
        input.direction === "Import US"
          ? "USImportTransitMinHours"
          : "TransitMinHours",
      );
      if (!Number.isFinite(minTransit))
        throw new Error("Thiếu ngưỡng transit trong CT_Settings.");
      if (!reason && flight.selfTransfer) reason = "Self-transfer";
      if (!reason && transit && transit < minTransit) reason = `Transit ${transit} giờ, cần tối thiểu ${minTransit} giờ`;
      const policy = policies.find(
        (x) =>
          x.Airline?.toUpperCase() === flight.airline.toUpperCase() &&
          x.Cabin?.toLowerCase() === flight.cabin.toLowerCase(),
      );
      if (!reason && usesBaggage &&
        (!policy || policy.Currency !== "USD")) reason = "Thiếu chính sách hành lý bằng USD";
      if (reason) {
        rejected.push({ airline: flight.airline, number: flight.number, reason });
        return null;
      }
      const priced = calculateFormula(formula, { ...input, product: "OBC", flight },
        { baggage: policies, rates: [] }, settings);
      const dayBlock = formula.blocks?.find((block) => block.type === "perDay") ||
        (formula.rows?.some((row) => row.tokens.some((tile) => tile.type === "input" && tile.key === "days")) ? {} : null);
      const days = dayBlock ? chargeDays(flight.departure, flight.arrival, !!dayBlock.includeWeekends) : 0;
      const breakdown = priced.breakdown;
      const excess = breakdown["Excess baggage"] || breakdown.Excess || 0;
      return {
        ...flight,
        inputIndex: index,
        price: priced.total,
        currency: priced.currency,
        formulaVersion: priced.formulaVersion,
        priceLines: priced.lines,
        ticket: (breakdown["Vé máy bay"] || 0) + (breakdown["Hệ số an toàn vé"] || 0) + (breakdown["Tiền vé"] || 0),
        excess,
        flyer: breakdown["Flyer Charges"] || breakdown.Flyer || 0,
        first: breakdown["First Mile"] || breakdown["First mile"] || 0,
        last: breakdown["Last Mile"] || breakdown["Last mile"] || 0,
        profit: breakdown.Profit || 0,
        reason: `${flight.airline} ${flight.number}; ${dayBlock ? `${days} ngày flyer; ` : ""}${usesBaggage ? `excess ${excess.toFixed(0)} USD` : `công thức v${formula.version}`}`,
        warning: transit ? `Transit ${transit} giờ` : "Bay thẳng",
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.price - b.price)
    .slice(0, 3)
    .map((x, i) => ({ ...x, option: "ABC"[i] }));
  return { options, rejected };
}
export function quoteObc(input, policies, settings, formula) {
  return quoteObcDetails(input, policies, settings, formula).options;
}
export function matchingRules(shipment, rules, trigger) {
  const count = JSON.parse(shipment.PackagesJson || "[]").length;
  const normalizedTrigger = String(trigger || "").trim().replace(/\s+/g, " ").toLocaleLowerCase("vi");
  return rules.filter(
    (r) =>
      r.Active === "Yes" &&
      (!r.EffectiveAt ||
        (shipment.CreatedAt &&
          new Date(shipment.CreatedAt) >= new Date(r.EffectiveAt))) &&
      String(r.Trigger || "").trim().replace(/\s+/g, " ").toLocaleLowerCase("vi") === normalizedTrigger &&
      (r.Product === "*" || r.Product === shipment.Product) &&
      (r.Route === "*" ||
        r.Route === `${shipment.Origin}-${shipment.Destination}`) &&
      count >= Number(r.MinPackages || 0),
  );
}
export function nextCode(product, shipments, today = new Date()) {
  const month =
    String(today.getFullYear()).slice(-2) +
    String(today.getMonth() + 1).padStart(2, "0");
  const prefix = `${product}-${month}-`;
  const largest = shipments
    .filter((x) => x.Code?.startsWith(prefix))
    .reduce(
      (max, x) => Math.max(max, Number(x.Code.slice(prefix.length)) || 0),
      0,
    );
  return prefix + String(largest + 1).padStart(3, "0");
}
