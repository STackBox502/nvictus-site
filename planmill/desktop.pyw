"""Windows desktop entry point for Planmill's local workspace."""
import threading
import tkinter as tk
from tkinter import messagebox
import webbrowser

PORT = 8797
URL = f'http://127.0.0.1:{PORT}/'


def main():
    app = tk.Tk()
    app.title('Planmill Studio')
    app.configure(bg='#102f30', padx=26, pady=22)
    app.resizable(False, False)
    app.withdraw()
    server = None
    worker = None
    try:
        import studio
        try:
            server = studio.start_studio(PORT)
        except OSError as err:
            if not studio.running_studio(PORT):
                raise RuntimeError(f'Could not open {URL}\n{err}\n\n'
                                   'Check for another app on port 8797, then reopen Planmill.') from err
            webbrowser.open(URL)
            return
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        if not studio.running_studio(PORT):
            raise RuntimeError(f'Planmill could not load its start page at {URL}')

        def open_workspace():
            if not webbrowser.open(URL):
                messagebox.showinfo('Open Planmill', f'Open {URL} in your usual browser.', parent=app)

        def stop():
            if messagebox.askyesno('Stop Planmill?', 'Open tabs will lose access to the local library and 3D model until you restart Planmill. Stop now?', parent=app):
                app.quit()

        def label(text, size, color, weight='normal'):
            tk.Label(app, text=text, bg='#102f30', fg=color,
                     font=('Segoe UI', size, weight), anchor='w').pack(fill='x')

        label('Planmill Studio', 20, '#ffffff', 'bold')
        label('●  Running on this computer', 11, '#8ce5c2', 'bold')
        address = tk.StringVar(app, value=URL)
        tk.Entry(app, textvariable=address, state='readonly', readonlybackground='#204143',
                 relief='flat', fg='white', font=('Consolas', 12)).pack(fill='x', ipady=6, pady=14)
        label('Use the same browser to see your saved projects.', 10, '#ecf6f0')
        label('Minimize this window to keep the workspace online.', 10, '#ecf6f0')
        row = tk.Frame(app, bg='#102f30')
        row.pack(fill='x', pady=(20, 0))
        for title, action, primary in [('Open Planmill', open_workspace, True),
                                       ('Minimize', app.iconify, False), ('Stop', stop, False)]:
            tk.Button(row, text=title, command=action, bg='#8ce5c2' if primary else '#285052',
                      fg='#102f30' if primary else 'white', font=('Segoe UI', 10, 'bold'),
                      padx=13, pady=6, relief='flat', cursor='hand2').pack(side='left', padx=(0, 8))
        app.protocol('WM_DELETE_WINDOW', app.iconify)
        app.deiconify()
        app.after(150, open_workspace)
        app.mainloop()
    except Exception as err:
        messagebox.showerror('Planmill could not start', str(err), parent=app)
    finally:
        if worker and worker.is_alive():
            server.shutdown()
        if server is not None:
            server.server_close()
        app.destroy()


if __name__ == '__main__':
    main()
