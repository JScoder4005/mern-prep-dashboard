# 01.01 - Linux Command Line Basics

[DevOps index](/) · [Linux chapters](/sections/devops-linux)

**By the end you can** open a Linux shell on Mac, Windows or Linux, move around, manage files, fix a "Permission denied" error, and write a small script.

## Why this comes first

Most servers, Docker containers and Kubernetes nodes run Linux, and you usually reach them through a text window with no mouse. Docker, Jenkins and Kubernetes all assume you can work this way.

## The idea in one picture

```mermaid
flowchart LR
    You -->|type a command| Terminal
    Terminal --> Shell["Shell (bash or zsh)"]
    Shell -->|runs a program| Kernel[Linux kernel]
    Kernel --> HW[Files, network, CPU]
    HW -->|output| Terminal
```

- **Terminal:** the window you type in.
- **Shell:** the program that reads your command and runs it. Linux servers mostly use `bash`. A Mac uses `zsh`, which behaves almost the same for this lesson.
- **Kernel:** the core of the operating system, which controls the hardware.

A command has three parts:

```text
ls      -l        app
command option    argument
(what)  (how)     (on what)
```

---

## Evening 1: Set up and move around

### Watch first

[![Watch the video](https://img.youtube.com/vi/ZtqBQ68cfJc/hqdefault.jpg)](https://www.youtube.com/watch?v=ZtqBQ68cfJc)

[The 50 Most Popular Linux & Terminal Commands](https://www.youtube.com/watch?v=ZtqBQ68cfJc), freeCodeCamp. Watch **0:04:37 to 1:00:40**. It covers what Linux is, setup on all three systems, `pwd`, `ls` and `cd`.

### Set up your computer

#### Mac

1. Press `Cmd + Space`, type `Terminal` and press Enter.
2. Run `uname -s`. It prints `Darwin`, the name of the Mac kernel.

A Mac is not Linux, but every command in this lesson works on it. For later lessons, use a real Linux shell through Docker:

```bash
mkdir -p ~/devops-lab
docker run -it --rm -v ~/devops-lab:/lab -w /lab ubuntu:24.04 bash
```

Type `exit` to leave. Your files stay in `~/devops-lab` on the Mac.

#### Windows

Use WSL, which runs real Linux inside Windows. It needs Windows 11, or Windows 10 version 2004 or later.

1. Right-click **PowerShell** and choose **Run as administrator**.
2. Run this command, then restart the computer:

   ```powershell
   wsl --install
   ```

3. Open **Ubuntu** from the Start menu and create a username and password. The password stays invisible while you type.
4. Run `uname -s`. It prints `Linux`.

> **Tip**
>
> **Keep your work inside Linux.**
> Work in your Linux home folder (`~`), not under `/mnt/c`, because it is faster and permissions behave correctly. Run `explorer.exe .` to open the current folder in Windows.

Official guide: [Install WSL](https://learn.microsoft.com/en-us/windows/wsl/install)

#### Linux

1. On Ubuntu, press `Ctrl + Alt + T`.
2. Run `uname -s`. It prints `Linux`.

### Where am I?

Linux has one folder tree that starts at `/`, called the root.

```mermaid
flowchart TD
    R["/"] --> etc["/etc<br>settings"]
    R --> var["/var<br>logs and changing data"]
    R --> home["/home<br>users' files"]
    R --> usr["/usr<br>programs"]
    R --> tmp["/tmp<br>temporary files"]
    home --> you["/home/you<br>also written as ~"]
```

On a Mac, home folders are under `/Users` instead of `/home`.

| Command | What it does |
| --- | --- |
| `pwd` | Shows the folder you are in |
| `ls` | Lists files |
| `ls -la` | Lists all files with details, including hidden ones that start with `.` |
| `cd app/logs` | Goes into a folder |
| `cd ..` | Goes up one level |
| `cd ~` | Goes to your home folder |
| `cd -` | Goes back to the previous folder |
| `man ls` | Opens the manual, `q` quits |

- An **absolute path** starts with `/` and works from anywhere: `/var/log`.
- A **relative path** starts from where you are: `app/logs`.

### Practice

```bash
mkdir -p ~/devops-lab/lesson-01
cd ~/devops-lab/lesson-01
pwd
mkdir -p app/logs app/config
ls
cd app/logs
pwd
cd ../..
pwd
```

<details>
<summary>Guess first: where does <code>cd ../..</code> take you from <code>app/logs</code>?</summary>
Up two levels, back to <code>lesson-01</code>. Each <code>..</code> means one level up.
</details>

> **Tip**
>
> **Save time.**
> Press `Tab` to complete names, the up arrow for earlier commands, `Ctrl + C` to stop a command, and `Ctrl + R` to search your history.

---

## Evening 2: Files, permissions and a script

### Watch first

In the [same video](https://www.youtube.com/watch?v=ZtqBQ68cfJc), watch **1:00:40 to 1:53:52** for files, then **4:31:08 to the end** for permissions.

### Create, read, copy, move, delete

| Command | What it does |
| --- | --- |
| `touch server.js` | Creates an empty file |
| `echo "text" > file` | Writes text and **replaces** the file |
| `echo "text" >> file` | Adds text to the end |
| `cat file` | Prints the whole file |
| `less file` | Opens a long file page by page, `q` quits |
| `head -n 3 file` / `tail -n 3 file` | Shows the first or last 3 lines |
| `tail -f file` | Follows a log as it grows, `Ctrl + C` stops |
| `cp a b` / `cp -r dir1 dir2` | Copies a file, or a folder |
| `mv a b` | Moves or renames |
| `rm -i file` | Deletes after asking |

Run these from `~/devops-lab/lesson-01`:

```bash
touch app/server.js
echo "PORT=3000" > app/config/.env
echo "LOG=info" >> app/config/.env
cat app/config/.env
ls app/config        # looks empty, because .env is hidden
ls -la app/config    # now you can see it

cp app/server.js app/server.backup.js
mv app/server.backup.js app/old-server.js
rm -i app/old-server.js

seq 1 100 > app/logs/numbers.txt
head -n 3 app/logs/numbers.txt
tail -n 3 app/logs/numbers.txt
wc -l app/logs/numbers.txt
```

> **Warning**
>
> **There is no recycle bin.**
> `rm` deletes for good. `rm -r` deletes a folder and everything in it. Run `pwd` and `ls` first, and never run an `rm -rf` command you do not understand.

### Permissions

```bash
printf '#!/usr/bin/env bash\necho "Hello from $(whoami)"\n' > hello.sh
./hello.sh
```

This fails with `Permission denied`. Run `ls -l hello.sh` to see why:

```text
-rw-r--r--
│└┬┘└┬┘└┬┘
│ │  │  └── others:   read
│ │  └───── group:    read
│ └──────── owner:    read, write
└────────── type:     - is a file, d is a folder
```

No one has `x`, the permission to execute. Add it for the owner and try again:

```bash
chmod u+x hello.sh
ls -l hello.sh       # now starts with -rwx
./hello.sh
```

You will also see permissions as numbers, where read = 4, write = 2 and execute = 1:

| Number | Meaning | Typical use |
| --- | --- | --- |
| `644` | Owner writes, everyone reads | Normal files |
| `755` | Owner does everything, others read and run | Scripts and folders |
| `600` | Only the owner reads and writes | SSH keys, secrets |

`chmod 777` lets everyone change the file. Avoid it, even when a tutorial suggests it.

### Mini project: setup-project.sh

Create `setup-project.sh` in your editor. It builds a new project folder in one command.

```bash
#!/usr/bin/env bash
set -euo pipefail

name="${1:?Give a project name, for example: ./setup-project.sh my-api}"

mkdir -p "$name"/{src,config,logs}
touch "$name/src/server.js"
echo "PORT=3000" > "$name/config/.env"
echo "# $name" > "$name/README.md"

echo "Created $name:"
find "$name" | sort
```

```bash
chmod u+x setup-project.sh
./setup-project.sh my-api
```

- `#!/usr/bin/env bash` tells the system to run the file with bash.
- `set -euo pipefail` stops the script when something goes wrong.
- `$1` is the first word you type after the script name.

**Your turn:** make it also create a `.gitignore` that contains `.env` and `logs/`.

---

## The same commands in PowerShell

You do not need these if you use WSL. They help when you are on a Windows machine without it.

| Linux and Mac | PowerShell |
| --- | --- |
| `pwd` | `Get-Location` |
| `ls -la` | `Get-ChildItem -Force` |
| `cd folder` | `Set-Location folder` |
| `mkdir app` | `New-Item -ItemType Directory app` |
| `touch file` | `New-Item file` |
| `cat file` | `Get-Content file` |
| `tail -f file` | `Get-Content file -Wait` |
| `cp a b` | `Copy-Item a b` |
| `mv a b` | `Move-Item a b` |
| `rm file` | `Remove-Item file` |
| `grep text file` | `Select-String text file` |

## Common errors

| Error                       | Cause                                 | Fix                                          |
| --------------------------- | ------------------------------------- | -------------------------------------------- |
| `command not found`         | Typo, or the program is not installed | Check the spelling, then install it          |
| `No such file or directory` | Wrong folder or wrong name            | Run `pwd` and `ls`                           |
| `Permission denied`         | Missing permission                    | Run `ls -l`, then `chmod` only what you need |
| `Is a directory`            | The command expected a file           | Use `cp -r`, or name a file                  |
| `bad interpreter: ^M`       | The script has Windows line endings   | Save the file with LF endings                |
|                             |                                       |                                              |

## Interview questions

<details>
<summary>What is the difference between an absolute and a relative path?</summary>
An absolute path starts from <code>/</code> and works anywhere. A relative path depends on the current folder.
</details>

<details>
<summary>What is the difference between <code>&gt;</code> and <code>&gt;&gt;</code>?</summary>
<code>&gt;</code> replaces the file and <code>&gt;&gt;</code> adds to the end.
</details>

<details>
<summary>What does <code>chmod 755</code> mean?</summary>
The owner can read, write and execute. The group and others can read and execute.
</details>

<details>
<summary>How do you watch a log file live?</summary>
Use <code>tail -f app.log</code>. To see only errors, use <code>tail -f app.log | grep ERROR</code>.
</details>

## Key points to remember

Copy these into your notebook.

**Moving around**

| Command | Meaning |
| --- | --- |
| `pwd` | Where am I? Check before creating or deleting |
| `cd ..` | One folder up (`cd ../..` is two) |
| `cd /` | Root of the system |
| `cd ~` | Home folder |
| `cd -` | Previous folder |

**Files**

- `>` replaces the whole file. `>>` adds to the end.
- Names that start with `.` are hidden. Use `ls -a` or `ls -la`.
- `touch` creates an empty file. `echo "text" > file` puts text in it.
- `mv` moves or renames. `cp` copies.
- Lost a folder? `find ~ -maxdepth 4 -type d -name "devops-lab" 2>/dev/null`

**Permissions**

- `r` = 4, `w` = 2, `x` = 1, in the order owner, group, others.
- `Permission denied` on a script: check `ls -l`, then `chmod u+x script.sh`.
- `+` adds a permission and `-` removes it.
- `644` normal files, `755` scripts and folders, `600` secrets. Avoid `777`.

**Scripts**

- The first line `#!/usr/bin/env bash` says which program runs the file.
- `set -euo pipefail` stops the script at the first problem.
- `$1` is the first word typed after the script name.
- `mkdir -p` creates missing parent folders, and `{a,b,c}` makes several at once.
- Run it with `chmod u+x script.sh`, then `./script.sh name`.
- Put `.env` in `.gitignore` so passwords are not pushed to GitHub.

## Done when

- [ ] I can reach a Linux shell and find my way around with `pwd`, `ls` and `cd`
- [ ] I can explain `-rw-r--r--` without looking
- [ ] `setup-project.sh` works and also creates `.gitignore`
- [ ] I answered the interview questions aloud

## More videos

- Shorter alternative: [Introduction to Linux & Terminal Commands](https://www.youtube.com/watch?v=iwolPf6kN-k), Kunal Kushwaha, 1 h 57 min
- Quick revision: [60 Linux Commands you NEED to know](https://www.youtube.com/watch?v=gd7BXuUQ91w), NetworkChuck, 11 min

---
Next: [01.02 - Linux Text Tools](/notes/devops-linux/01-02-linux-text-tools)
