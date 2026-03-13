import { Command } from "commander";
import * as api from "./api.js";

function output(result: { ok: boolean; data?: any; error?: string; code?: string }) {
  console.log(JSON.stringify(result));
  process.exit(result.ok ? 0 : 1);
}

const program = new Command()
  .name("govspend-cli")
  .description("CLI for the GovSpend government spending intelligence API")
  .version("1.0.0");

// --- Auth commands ---

program
  .command("login")
  .description("Authenticate with GovSpend (email/password from .env or args)")
  .option("--email <email>", "GovSpend email")
  .option("--password <password>", "GovSpend password")
  .action(async (opts) => {
    output(await api.login(opts.email, opts.password));
  });

program
  .command("set-token")
  .description("Set JWT token directly (e.g. from browser localStorage)")
  .argument("<jwt>", "JWT access token")
  .action(async (jwt) => {
    output(await api.setToken(jwt));
  });

program
  .command("whoami")
  .description("Show current authenticated user")
  .action(async () => {
    output(await api.whoami());
  });

// --- Saved Searches ---

const searches = program
  .command("searches")
  .description("Manage saved searches");

searches
  .command("list")
  .description("List saved searches")
  .option("--limit <n>", "Max results", "50")
  .option("--skip <n>", "Skip results", "0")
  .action(async (opts) => {
    output(await api.listSavedSearches(parseInt(opts.limit), parseInt(opts.skip)));
  });

searches
  .command("get")
  .description("Get saved search details")
  .argument("<id>", "Saved search ID")
  .action(async (id) => {
    output(await api.getSavedSearch(id));
  });

// --- Exports ---

const exports_ = program
  .command("exports")
  .description("Manage data exports");

exports_
  .command("list")
  .description("List exports")
  .option("--limit <n>", "Max results", "50")
  .option("--skip <n>", "Skip results", "0")
  .action(async (opts) => {
    output(await api.listExports(parseInt(opts.limit), parseInt(opts.skip)));
  });

exports_
  .command("create")
  .description("Create a new export from a saved search (costs credits)")
  .requiredOption("--saved-search <id>", "Saved search ID")
  .requiredOption("--type <type>", "Export type: PurchaseOrders, CompanyStats, BidExport")
  .option("--format <format>", "Output format: CSV or Excel", "CSV")
  .action(async (opts) => {
    output(await api.createExport(opts.savedSearch, opts.type, opts.format));
  });

exports_
  .command("status")
  .description("Check export status")
  .argument("<id>", "Export ID")
  .action(async (id) => {
    output(await api.getExport(id));
  });

exports_
  .command("download")
  .description("Download an export file")
  .argument("<id>", "Export ID")
  .option("--output <path>", "Output file path (prints content to stdout if not specified)")
  .action(async (id, opts) => {
    output(await api.downloadExport(id, opts.output));
  });

exports_
  .command("url")
  .description("Get signed download URL for an export")
  .argument("<id>", "Export ID")
  .action(async (id) => {
    output(await api.getExportDownloadUrl(id));
  });

// --- Credits ---

program
  .command("credits")
  .description("Show export credit usage")
  .option("--org <id>", "Filter by organization ID")
  .option("--limit <n>", "Max results", "20")
  .action(async (opts) => {
    output(await api.listCredits(opts.org, parseInt(opts.limit)));
  });

// --- Users ---

program
  .command("users")
  .description("List organization users")
  .option("--limit <n>", "Max results", "50")
  .action(async (opts) => {
    output(await api.listUsers(parseInt(opts.limit)));
  });

program.parse();
