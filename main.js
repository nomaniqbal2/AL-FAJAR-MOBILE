const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("node:path");
const { initDatabase, getDashboard, listProducts, addProduct, listCustomers, addCustomer, createSale, listSales } = require("./store");

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1100,
    minHeight: 720,
    backgroundColor: "#f6f8f5",
    title: "AL FAJAR MOBILE — Smart Shop Management",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
}

app.whenReady().then(() => {
  initDatabase(app.getPath("userData"));
  ipcMain.handle("dashboard:get", () => getDashboard());
  ipcMain.handle("products:list", () => listProducts());
  ipcMain.handle("products:add", (_event, data) => addProduct(data));
  ipcMain.handle("customers:list", () => listCustomers());
  ipcMain.handle("customers:add", (_event, data) => addCustomer(data));
  ipcMain.handle("sales:create", (_event, data) => createSale(data));
  ipcMain.handle("sales:list", () => listSales());
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
