import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("openloopsDesktop", {
  getServer: (): Promise<string | null> =>
    ipcRenderer.invoke("openloops:get-server"),
  setServer: (url: string): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke("openloops:set-server", url),
});
