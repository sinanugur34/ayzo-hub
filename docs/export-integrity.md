# Export integrity and evidence provenance

AYZO's existing Pro and Advanced data-export endpoint returns JSON or CSV and now attaches SHA-256 integrity metadata computed from the exact UTF-8 content. The browser verifies the downloaded bytes before offering the file and a separate .sha256 companion. Existing schema version, CSV columns, entitlements and quota remain unchanged.

Keep the original digest in a trusted location and preserve the original exported bytes. For example, on systems with GNU coreutils, put the file and its .sha256 companion in the same directory and run `sha256sum -c <checksum filename>`. No upload is needed. Editing a file, including spreadsheet re-saving, newline changes or encoding conversion, may change the checksum.

## Trust boundary

The current request sends a snapshot from the client. A server-generated digest is not a digital signature and cannot prove the truth, origin or completeness of that snapshot. Both the file and an untrusted accompanying hash could be replaced. A match means consistency with a trusted reference digest only. The exported report now states this limitation explicitly. Filenames and report contents can contain research addresses; protect them before sharing.

## Next stage

- Establish server-owned evidence snapshots with subject binding, source references, observation times, coverage and access control. Do not assert independent provider verification without those records.
- Add PDF export using a reviewed renderer with multilingual font support, pagination and resource limits; calculate a separate digest from the final PDF bytes. Do not treat a print-to-PDF conversion of a CSV as the same file.
- Evaluate an asymmetric signing key and key rotation/verification policy separately. Never label an unsigned export as signed or legally admissible evidence.
- Validate authenticated Pro/Advanced export, Free denial, Unicode, CSV formula protections, tampered bytes and checksum download in a real browser before release.
