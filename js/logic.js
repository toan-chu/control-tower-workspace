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
function workingDays(start, end) {
  const from = new Date(start),
    to = new Date(end);
  let days = 0;
  for (
    let t = Date.UTC(
      from.getUTCFullYear(),
      from.getUTCMonth(),
      from.getUTCDate(),
    );
    t <= Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate());
    t += 86400000
  )
    if (![0, 6].includes(new Date(t).getUTCDay())) days++;
  return Math.max(1, days);
}
export function routeRate(product, origin, destination, rates) {
  return rates.find(
    (x) =>
      x.Product === product &&
      x.Origin?.toUpperCase() === origin.toUpperCase() &&
      x.Destination?.toUpperCase() === destination.toUpperCase(),
  );
}
export function quoteObc(input, policies, settings) {
  const kg = input.packages.reduce((n, p) => n + Number(p.kg || 0), 0);
  const safety = settings("TicketSafetyFactor");
  const profit = settings("Profit");
  const flyerDay = settings("FlyerDailyCharge");
  const first = settings("FirstMile");
  const last = settings("LastMile");
  if (![safety, profit, flyerDay, first, last].every(Number.isFinite))
    throw new Error("Thiếu cấu hình giá trong CT_Settings.");
  return input.flights
    .map((flight, index) => {
      if (new Date(flight.arrival) <= new Date(flight.departure)) return null;
      if (input.readyUtc && new Date(flight.departure) < new Date(input.readyUtc))
        return null;
      if (input.deadlineUtc && new Date(flight.arrival) > new Date(input.deadlineUtc))
        return null;
      const transit = Number(flight.transitHours || 0);
      const minTransit = settings(
        input.direction === "Import US"
          ? "USImportTransitMinHours"
          : "TransitMinHours",
      );
      if (!Number.isFinite(minTransit))
        throw new Error("Thiếu ngưỡng transit trong CT_Settings.");
      if (flight.selfTransfer || (transit && transit < minTransit)) return null;
      const policy = policies.find(
        (x) =>
          x.Airline?.toUpperCase() === flight.airline.toUpperCase() &&
          x.Cabin?.toLowerCase() === flight.cabin.toLowerCase(),
      );
      if (!policy || policy.Currency !== "USD") return null;
      const excess =
        Math.max(0, kg - Number(policy.IncludedKg || 0)) *
        Number(policy.ExcessPerKg || 0);
      const days = workingDays(flight.departure, flight.arrival);
      const ticket = Number(flight.ticket) * safety;
      const price =
        Math.round(
          (first + ticket + excess + days * flyerDay + profit + last) * 100,
        ) / 100;
      return {
        ...flight,
        inputIndex: index,
        price,
        ticket,
        excess,
        flyer: days * flyerDay,
        first,
        last,
        profit,
        reason: `${flight.airline} ${flight.number}; ${days} ngày flyer; excess ${excess.toFixed(0)} USD`,
        warning: transit ? `Transit ${transit} giờ` : "Bay thẳng",
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.price - b.price)
    .slice(0, 3)
    .map((x, i) => ({ ...x, option: "ABC"[i] }));
}
export function matchingRules(shipment, rules, trigger) {
  const count = JSON.parse(shipment.PackagesJson || "[]").length;
  return rules.filter(
    (r) =>
      r.Active === "Yes" &&
      (!r.EffectiveAt ||
        (shipment.CreatedAt &&
          new Date(shipment.CreatedAt) >= new Date(r.EffectiveAt))) &&
      r.Trigger === trigger &&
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
