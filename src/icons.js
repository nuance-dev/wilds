// The icon people open Wilds with: in Applications, the Start menu or the app list.
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { command, writeCommand } from './chief.js'
import { at, remove, root, user, version } from './home.js'

const picture = (name) => join(root, 'icons', name)
const inShell = (path) => `'${path.replaceAll("'", "'\\''")}'`
const inXml = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')

const places = {
  darwin: () => join(user, 'Applications', 'Wilds.app'),
  win32: () => join(process.env.APPDATA ?? join(user, 'AppData', 'Roaming'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Wilds.lnk'),
  linux: () => join(process.env.XDG_DATA_HOME || join(user, '.local', 'share'), 'applications', 'wilds.desktop'),
}

const make = {
  darwin(app) {
    mkdirSync(join(app, 'Contents', 'MacOS'), { recursive: true })
    mkdirSync(join(app, 'Contents', 'Resources'), { recursive: true })
    const facts = { CFBundleName: 'Wilds', CFBundleDisplayName: 'Wilds', CFBundleIdentifier: 'dev.nuance.wilds', CFBundleVersion: version, CFBundleShortVersionString: version, CFBundlePackageType: 'APPL', CFBundleExecutable: 'Wilds', CFBundleIconFile: 'Wilds' }
    const lines = Object.entries(facts).map(([key, value]) => `<key>${key}</key><string>${inXml(value)}</string>`)
    // Naming both chips keeps a Mac from asking to install Rosetta for a script.
    writeFileSync(join(app, 'Contents', 'Info.plist'), `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
${lines.join('\n')}
<key>LSUIElement</key><true/>
<key>LSArchitecturePriority</key><array><string>arm64</string><string>x86_64</string></array>
</dict></plist>
`)
    writeFileSync(join(app, 'Contents', 'MacOS', 'Wilds'), `#!/bin/sh\nexec ${inShell(command())} open\n`, { mode: 0o755 })
    if (existsSync(picture('Wilds.icns'))) copyFileSync(picture('Wilds.icns'), join(app, 'Contents', 'Resources', 'Wilds.icns'))
  },
  win32(link) {
    const word = (text) => `'${text.replaceAll("'", "''")}'`
    const target = join(at('app'), 'wilds.exe')
    const script = `$s = (New-Object -ComObject WScript.Shell).CreateShortcut(${word(link)}); $s.TargetPath = ${word(existsSync(target) ? target : command())}; $s.Arguments = 'open'; $s.WindowStyle = 7; $s.WorkingDirectory = ${word(at())}; $s.Description = 'Wilds'; ${existsSync(picture('wilds.ico')) ? `$s.IconLocation = ${word(picture('wilds.ico'))}; ` : ''}$s.Save()`
    spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { stdio: 'ignore', windowsHide: true, timeout: 20_000 })
  },
  linux(file) {
    writeFileSync(file, `[Desktop Entry]
Type=Application
Name=Wilds
Comment=Every agent you run, as a living world
Exec="${command().replace(/(["\\$`])/g, '\\$1').replaceAll('%', '%%')}" open
Icon=${picture('wilds.png')}
Terminal=false
Categories=Development;
`, { mode: 0o755 })
  },
}

const system = () => (process.platform in places ? process.platform : 'linux')

export function addIcons() {
  writeCommand()
  const place = places[system()]()
  mkdirSync(dirname(place), { recursive: true })
  make[system()](place)
  return existsSync(place) ? place : null
}
export const removeIcons = () => remove(places[system()]())
