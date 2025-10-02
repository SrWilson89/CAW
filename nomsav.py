import subprocess
import datetime
import time

# --- CONFIGURACIÓN ---
# Define la ruta de tu repositorio y la rama principal (puede ser 'main' o 'master')
REPO_PATH = "C:\\xampp\\htdocs\\colalcwil"
BRANCH = "main" # Cambia a 'master' si usas esa rama

# Intervalo de espera para el pull/push automático (en segundos)
# 1800 segundos = 30 minutos
PULL_INTERVAL = 1800 
# ---------------------

def run_command(command, cwd=REPO_PATH):
    """Ejecuta un comando de sistema y maneja la salida y errores."""
    try:
        # Usa subprocess.run() para ejecutar el comando
        result = subprocess.run(
            command,
            cwd=cwd,
            shell=True,
            check=True,  # Lanza una excepción si el comando falla
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            encoding='utf-8'
        )
        return result.stdout.strip()
    except subprocess.CalledProcessError as e:
        print(f"\n[ERROR - Comando: {' '.join(command) if isinstance(command, list) else command}]")
        print(f"Salida de error: {e.stderr.strip()}")
        return None
    except FileNotFoundError:
        print("\n[ERROR] Parece que Git no está instalado o no está en el PATH.")
        return None

def check_local_changes():
    """Comprueba si hay archivos modificados o sin seguimiento (untracked)."""
    # El comando git status --porcelain muestra una línea por cada cambio
    status = run_command(["git", "status", "--porcelain"])
    return bool(status)

def automated_commit():
    """Realiza git add y git commit con marca de tiempo."""
    timestamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    commit_message = f"Auto-guardado: {timestamp}"

    print(f"--- {timestamp}: Realizando Commit... ---")
    
    # 1. git add -A
    run_command(["git", "add", "-A"])
    
    # 2. git commit
    output = run_command(["git", "commit", "-m", commit_message])
    
    if output and "nothing to commit" in output:
        print(" -> No hay cambios nuevos para commitear. Omitido.")
        return False
    elif output:
        print(f" -> Commit exitoso. {output.splitlines()[-1]}")
        return True
    return False

def pull_and_push(commit_made):
    """Realiza git pull, y si hay un commit nuevo o cambios remotos, hace push."""
    print(f"\n[{datetime.datetime.now().strftime('%H:%M:%S')}] Iniciando Sincronización...")
    
    # 1. git pull
    print(" -> Pull (descargando cambios remotos)...")
    pull_output = run_command(["git", "pull", "origin", BRANCH])
    
    if pull_output is None or "fatal: " in pull_output:
        print(" [AVISO] Pull falló o hay errores. Se omite el Push.")
        return
        
    # 2. git push (solo si se hizo un commit o si el pull trajo cambios que hay que subir)
    # Si el pull fue exitoso, y si hicimos un commit localmente, hacemos push.
    if commit_made or ("Updating" in pull_output):
        print(" -> Push (subiendo cambios locales)...")
        push_output = run_command(["git", "push", "origin", BRANCH])
        if push_output is None:
            print(" [ERROR] Push falló.")
        else:
            print(" -> Push exitoso.")
    else:
        print(" -> No hay cambios para subir. Sincronización completa.")


def main_loop():
    """Bucle principal para la ejecución cada 30 minutos (PULL_INTERVAL)."""
    print("\n==============================================")
    print(f"nomsav.py iniciado. Repositorio: {REPO_PATH}")
    print(f"Sincronización cada {PULL_INTERVAL // 60} minutos.")
    print("Presiona Ctrl+C para detener el script.")
    print("==============================================")

    while True:
        try:
            print("\n----------------------------------------------")
            
            # 1. Comprueba si hay cambios sin commitear
            if check_local_changes():
                # 2. Si hay cambios, haz el commit con marca de tiempo
                committed = automated_commit()
            else:
                print(f"[{datetime.datetime.now().strftime('%H:%M:%S')}] No hay cambios en archivos locales. Se omite el commit.")
                committed = False
            
            # 3. Realiza pull y push
            pull_and_push(committed)
            
            print("----------------------------------------------")
            print(f"Esperando {PULL_INTERVAL // 60} minutos hasta la próxima ejecución...")
            time.sleep(PULL_INTERVAL)

        except KeyboardInterrupt:
            print("\nScript detenido por el usuario (Ctrl+C). ¡Adiós!")
            break
        except Exception as e:
            print(f"\n[ERROR CRÍTICO] Un error inesperado ocurrió: {e}")
            time.sleep(60) # Espera 1 minuto antes de reintentar para no saturar

if __name__ == "__main__":
    main_loop()