# 01.02 - Linux Text Tools

[DevOps index](/) · [Linux chapters](/sections/devops-linux)

**By the end you can** search a server log with `grep`, count things with `sort` and `uniq`, pull out columns with `awk`, and turn it all into a script.

## Why this matters

When something breaks at work, the answer is usually in a log with thousands of lines. These tools find it in seconds, and they work the same on a server, in a container and in a Jenkins job.

## The idea in one picture

```mermaid
flowchart LR
    F[access.log] --> G["grep<br>pick lines"]
    G -->|pipe| A["awk<br>pick columns"]
    A -->|pipe| S["sort"]
    S -->|pipe| U["uniq -c<br>count"]
    U --> R[Answer]
```

The pipe `|` sends the output of one command into the next.

## Watch first

[![Watch the video](https://img.youtube.com/vi/ZtqBQ68cfJc/hqdefault.jpg)](https://www.youtube.com/watch?v=ZtqBQ68cfJc)

[The 50 Most Popular Linux & Terminal Commands](https://www.youtube.com/watch?v=ZtqBQ68cfJc), freeCodeCamp. Watch **1:53:52 to 2:36:52** for pipes, `sort`, `uniq`, `find` and `grep`. It does not cover `awk` or `sed`, so use the sections below for those.

## Set up

### Mac

`grep` and `sed` on a Mac differ slightly from Linux, so work inside an Ubuntu container:

```bash
mkdir -p ~/devops-lab
docker run -it --rm -v ~/devops-lab:/lab -w /lab ubuntu:24.04 bash
```

### Windows

Open **Ubuntu** (WSL, set up in 01.01) and run:

```bash
mkdir -p ~/devops-lab && cd ~/devops-lab
```

### Linux

```bash
mkdir -p ~/devops-lab && cd ~/devops-lab
```

### Create the practice log (all systems)

```bash
awk 'BEGIN {
  split("10.0.0.5 10.0.0.8 10.0.0.12 203.0.113.7 198.51.100.23", ip)
  split("/ /login /api/posts /api/generate /health", path)
  for (i = 1; i <= 500; i++) {
    code = 200
    if (i % 9 == 0)  code = 404
    if (i % 14 == 0) code = 500
    p = path[i % 5 + 1]; a = ip[i % 7 % 5 + 1]
    if (i % 25 == 0) { a = "203.0.113.7"; p = "/login"; code = 401 }
    printf "%s - - [23/Dec/2026:10:%02d:%02d +0530] \"GET %s HTTP/1.1\" %d %d\n",
      a, int(i / 60), i % 60, p, code, 200 + i * 7 % 900
  }
}' > access.log
```

Run `wc -l access.log`, which should print 500, then `head -n 3 access.log`.

```text
10.0.0.8 - - [23/Dec/2026:10:00:01 +0530] "GET /login HTTP/1.1" 200 207
$1            $4                    $5     $6   $7     $8       $9  $10
IP            time                              path           status size
```

## 1. grep finds lines

Guess what each command prints before you run it.

| Command | What it does |
| --- | --- |
| `grep '/login' access.log` | Lines containing the text |
| `grep -c '" 500 ' access.log` | Counts matching lines |
| `grep -n '/login' access.log` | Adds line numbers |
| `grep -v '/health' access.log` | Lines that do not match |
| `grep -i 'get' access.log` | Ignores upper and lower case |
| `grep -C 1 '" 401 ' access.log` | Adds one line before and after each match |
| `grep -E '" (4\|5)[0-9]{2} ' access.log` | Matches a pattern: any 4xx or 5xx status |
| `grep -oE '^[0-9.]+' access.log` | Prints only the matched part, here the IP |
| `grep -rn 'listen' /etc` | Searches every file in a folder |

> **Note**
>
> If you copy the `4|5` command from the plain text of this note, remove the backslash before `|`. It is only there because of the table.

> **Warning**
>
> `grep -c '500' access.log` gives 35, but `grep -c '" 500 ' access.log` gives 34. One response was 500 bytes long. Loose patterns give wrong numbers.

## 2. sort and uniq count things

Add one step at a time and look at the output each time:

```bash
grep -oE '^[0-9.]+' access.log
grep -oE '^[0-9.]+' access.log | sort
grep -oE '^[0-9.]+' access.log | sort | uniq -c
grep -oE '^[0-9.]+' access.log | sort | uniq -c | sort -rn
```

`uniq` only joins neighbouring lines, so `sort` must come first. The final `sort -rn` puts the largest number on top.

## 3. awk works with columns

```bash
awk '{print $9}' access.log | sort | uniq -c   # count each status code
awk '$9 >= 500 {print $7}' access.log          # paths that returned server errors
awk '{s += $10} END {print s/NR}' access.log   # average response size: 639.5
```

## 4. sed changes text, find locates files

```bash
sed -n '10,12p' access.log                     # show only lines 10 to 12
sed 's/203\.0\.113\.7/REDACTED/' access.log    # replace text in the output
find . -name '*.log' -size +10k                # find files by name and size
find /etc -name '*.conf' -type f | head        # files only, first ten
```

## Exercises

Try each one before you open the answer.

<details>
<summary>1. How many requests returned each status code, largest first?</summary>
<p>396 × 200, 50 × 404, 34 × 500, 20 × 401</p>
<pre><code>awk '{print $9}' access.log | sort | uniq -c | sort -rn</code></pre>
</details>

<details>
<summary>2. Which IP is behind all the failed logins (status 401)?</summary>
<p>203.0.113.7, with 20 failures</p>
<pre><code>grep '" 401 ' access.log | awk '{print $1}' | sort | uniq -c</code></pre>
</details>

<details>
<summary>3. How many requests were not health checks?</summary>
<p>400</p>
<pre><code>grep -vc '/health' access.log</code></pre>
</details>

<details>
<summary>4. How many requests came in each minute?</summary>
<p>59 in the first minute, then 60 each, and 21 in the last</p>
<pre><code>awk '{print substr($4,14,5)}' access.log | sort | uniq -c</code></pre>
</details>

## Mini project: report.sh

```bash
#!/usr/bin/env bash
set -euo pipefail

file="${1:?Usage: ./report.sh <logfile>}"

echo "Total requests: $(wc -l < "$file")"
echo "Server errors:  $(awk '$9 >= 500' "$file" | wc -l)"
echo "Top 3 IPs:"
awk '{print $1}' "$file" | sort | uniq -c | sort -rn | head -n 3
```

```bash
chmod u+x report.sh
./report.sh access.log
```

You should see 500 requests and 34 server errors.

**Your turn:** add a line that counts failed logins.

## The same commands in PowerShell

| Linux | PowerShell |
| --- | --- |
| `grep text file` | `Select-String text file` |
| `grep -v text file` | `Select-String -NotMatch text file` |
| `wc -l file` | `(Get-Content file).Count` |
| `sort file` | `Get-Content file \| Sort-Object` |
| `find . -name '*.log'` | `Get-ChildItem -Recurse -Filter *.log` |

## Common errors

| Problem | Cause | Fix |
| --- | --- | --- |
| `grep` seems to hang | No file given, so it waits for input | Press `Ctrl + C` and add the file name |
| `uniq -c` shows the same value twice | The input is not sorted | Put `sort` before it |
| `awk` prints nothing useful | Double quotes let the shell replace `$1` | Use single quotes |
| `sed` did not change the file | It only changes the output | Save to a new file with `>` |

## Interview questions

<details>
<summary>How do you find the top 10 IP addresses in a log?</summary>
<pre><code>awk '{print $1}' access.log | sort | uniq -c | sort -rn | head</code></pre>
</details>

<details>
<summary>How do you search for text in every file under a folder?</summary>
Use <code>grep -rn 'text' folder</code>. <code>-r</code> goes into subfolders and <code>-n</code> shows line numbers.
</details>

<details>
<summary>When do you use grep, awk and sed?</summary>
<code>grep</code> picks lines, <code>awk</code> works with columns, and <code>sed</code> changes text.
</details>

## Key points to remember

Copy these into your notebook.

- `grep 'text' file` finds lines.
- `-c` counts, `-n` shows line numbers, `-v` shows lines that do not match, `-i` ignores case.
- `-o` prints only the matched part, `-E` turns on extended patterns.
- `a | b` sends the output of `a` into `b`.
- `sort | uniq -c | sort -rn` counts and ranks. Always `sort` before `uniq`.
- Make patterns specific: search `'" 401 '`, not `'401'`.
- `awk '{print $1, $7}' file` prints columns. `awk '$9 == 404 {...}'` picks rows by a column value.
- `sed -n '10,12p' file` shows lines 10 to 12. `sed 's/old/new/' file` changes the output, not the file.
- `find . -type f -name '*.log'` finds files by name.
- In a script, `$( ... )` puts a command's result into text, and `wc -l` counts lines.
- `$1` in the script is the first argument. `$1` inside `awk '...'` is the first column.

## Done when

- [ ] My answers match, and I can explain each command
- [ ] `report.sh` works and also counts failed logins
- [ ] I can say why `sort` comes before `uniq -c`

---
Previous: [01.01 - Linux Command Line Basics](/notes/devops-linux/01-01-linux-command-line-basics)
