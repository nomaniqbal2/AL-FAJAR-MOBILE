const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("shopAPI", {
  dashboard: () => ipcRenderer.invoke("dashboard:get"),
  products: {
    list: () => ipcRenderer.invoke("products:list"),
    add: (data) => ipcRenderer.invoke("products:add", data)
  },
  customers: {
    list: () => ipcRenderer.invoke("customers:list"),
    add: (data) => ipcRenderer.invoke("customers:add", data)
  },
  sales: {
    create: (data) => ipcRenderer.invoke("sales:create", data),
    list: () => ipcRenderer.invoke("sales:list")
  }
});
