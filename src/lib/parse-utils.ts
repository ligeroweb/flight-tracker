/**
 * Extracts an IATA airport code from user input.
 * Handles formats like "New York (JFK)" -> "JFK" or plain "JFK" -> "JFK".
 */
export function extractAirportCode(input: string): string {
  if (input.includes('(')) {
    return input.split('(')[1].replace(')', '').trim();
  }
  return input.trim();
}

/**
 * Cleans a flight number string by removing parenthetical airline names
 * and collapsing internal whitespace.
 * e.g. "AA123 (American Airlines)" -> "AA123", "LH 9411" -> "LH9411"
 */
export function cleanFlightNumber(input: string): string {
  const base = input.includes('(') ? input.split(' ')[0] : input;
  return base.replace(/\s+/g, '');
}
