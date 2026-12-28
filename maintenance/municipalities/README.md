# Italian municipalities and postcodes

The address forms suggest the municipality from its first letters and fill in the postcode. The list is
`src/app/shared/municipalities/municipalities.json`, one line per municipality, most populated first:
`name|province|postcodes|name in the second official language`.

Update it (new municipalities are born by merger, usually on 1 January):

    node maintenance/municipalities/update-municipalities.mjs <commit of the source>

then review the diff and write the new commit in the script.

- **Source**: [RP92/comuni-italiani](https://github.com/RP92/comuni-italiani) at a pinned commit, licence CC BY 4.0.
  Municipalities from ISTAT, postcodes from Garda Informatica's "Database dei comuni italiani".
- **Limits**: Poste Italiane publishes no open list, so the postcodes are a good suggestion and not a proof.
  Some new municipalities have none. A big city has one per area: the form fills in the first and says to check it.
  The user can always change both fields, and the backend checks only the format.
- **Why in the bundle and not from a remote service**: it is reference data that changes about once a year. The search
  answers at once and also when the source is down, what the user types stays in the browser, and the
  Content-Security-Policy keeps `connect-src 'self'`. The file is a lazy chunk, loaded when the field takes the focus.
