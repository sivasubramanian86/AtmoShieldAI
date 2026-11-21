"""Scan all committable files for secrets, tokens, API keys, and credentials."""

import os
import re
import subprocess

def run_scan():
    files_raw = subprocess.check_output(
        ['git', 'ls-files', '--others', '--cached', '--exclude-standard']
    ).decode('utf-8')
    file_list = [f.strip() for f in files_raw.splitlines() if f.strip()]

    secret_patterns = [
        (r'AIzaSy[a-zA-Z0-9_\-]{33}', 'Google Cloud API Key'),
        (r'ghp_[a-zA-Z0-9]{36}', 'GitHub Personal Access Token'),
        (r'gho_[a-zA-Z0-9]{36}', 'GitHub OAuth Token'),
        (r'BEGIN (RSA|OPENSSH|DSA|EC|PGP) PRIVATE KEY', 'Private Key'),
    ]

    findings = []
    for fpath in file_list:
        if not os.path.isfile(fpath):
            continue
        if 'package-lock.json' in fpath or fpath.endswith('.pyc'):
            continue
        try:
            with open(fpath, 'r', encoding='utf-8', errors='ignore') as fp:
                content = fp.read()
            for pat, desc in secret_patterns:
                m = re.findall(pat, content)
                if m:
                    findings.append((fpath, desc, len(m)))
        except Exception:
            pass

    if findings:
        print("FAIL: Secrets detected!")
        for f, d, c in findings:
            print(f"  {f}: {d} ({c} match)")
        return False
    else:
        print(f"PASS: Zero secrets detected across all {len(file_list)} files.")
        return True

if __name__ == '__main__':
    run_scan()
