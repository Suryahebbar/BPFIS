# SALISB Backend (Express 5, ESM)

## Windows Runbook (PowerShell)

- Install dependencies
  - `npm install`

- Set environment
  - `Copy-Item .env.example .env`
  - Edit `.env` and set:
    - `PORT=4000`
    - `MONGODB_URI=your-mongodb-uri`
    - `CORS_ORIGIN=http://localhost:5173`
    - `JWT_SECRET=your-secret`
    - `BLOCKCHAIN_ENABLED=true|false`

- Start development server
  - `npm run dev`

- Start production server
  - `npm start`

- Health check
  - `curl http://localhost:4000/health`

- OpenAPI spec (if present)
  - `curl http://localhost:4000/openapi.json`

- Start local blockchain (Hardhat)
  - `npm run chain:start`

- Deploy agreement contract
  - `npm run chain:deploy`

- Enable on-chain features (.env)
  - Set:
    - `BLOCKCHAIN_ENABLED=true`
    - `BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545`
    - `BLOCKCHAIN_PRIVATE_KEY=<private-key>`
    - `BLOCKCHAIN_CONTRACT_ADDRESS=<deployed-address>`

- Test a protected API (replace `$TOKEN`)
  - `curl -G "http://localhost:4000/api/land/nearby" -H "Authorization: Bearer $TOKEN" --data-urlencode "lat=12.97" --data-urlencode "lng=77.59" --data-urlencode "radiusMeters=1000"`

- Troubleshooting
  - Clean install
    - `Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue; Remove-Item package-lock.json -ErrorAction SilentlyContinue`
    - `npm cache verify`
    - `npm install`
  - Verify MongoDB connectivity
  - Health check again: `curl http://localhost:4000/health`

## Notes
- Optional features behind env flags:
  - `BLOCKCHAIN_ENABLED`, `IPFS_ENABLED`
- Uploads served from `/uploads` (local disk).
