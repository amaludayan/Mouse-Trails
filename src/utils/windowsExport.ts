import { hexToRgb } from '../data/presets';
import { TrailConfig } from '../types/trail';

function f(n: number, digits = 3): string {
  return n.toFixed(digits) + 'f';
}

export function generatePowerShellOverlay(config: TrailConfig): string {
  const c1 = hexToRgb(config.primaryColor);
  const c2 = hexToRgb(config.secondaryColor);
  const styleId =
    config.style === 'comet'
      ? 1
      : config.style === 'firefly'
        ? 2
        : config.style === 'dots'
          ? 3
          : config.style === 'prism'
            ? 4
            : config.style === 'plasma'
              ? 5
              : 0; // ribbon

  return `<#
  LumenTrail - Windows 11 Neon Mouse Trail Overlay
  Generated with your custom settings from LumenTrail Studio.

  Features:
    - Zero-install: runs natively on Windows 11 (PowerShell + built-in WPF)
    - Click-through: never blocks clicks, drags, scrolling, or games
    - DPI-aware: aligns accurately at 125% / 150% / 200% laptop scaling
    - System tray icon: toggle Neon Trail / Normal Mouse or Exit anytime
    - Global hotkey: Ctrl + Alt + M toggles between Neon Trail and Normal Mouse

  How to run:
    Double-click Start_NeonTrail.bat (or run: powershell -STA -ExecutionPolicy Bypass -File NeonTrail.ps1)
#>

Add-Type -ReferencedAssemblies @(
    'PresentationFramework',
    'PresentationCore',
    'WindowsBase',
    'System.Windows.Forms',
    'System.Drawing',
    'System.Xaml'
) -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Media;
using Forms = System.Windows.Forms;
using Drawing = System.Drawing;

namespace LumenTrailApp
{
    public struct POINT
    {
        public int X;
        public int Y;
    }

    public class TrailPoint
    {
        public double X;
        public double Y;
        public double Age;
        public double Life;
        public double Hue;
    }

    public class Particle
    {
        public double X;
        public double Y;
        public double VX;
        public double VY;
        public double Age;
        public double Life;
        public double Size;
        public Color Col;
        public bool IsRing;
        public double Grow;
    }

    public class TrailHost : FrameworkElement
    {
        private readonly VisualCollection _visuals;
        private readonly DrawingVisual _visual;

        // Customized settings exported from LumenTrail Studio
        public int StyleMode = ${styleId}; // 0=ribbon, 1=comet, 2=firefly, 3=dots, 4=prism, 5=plasma
        public Color PrimaryColor = Color.FromRgb(${c1.r}, ${c1.g}, ${c1.b});
        public Color SecondaryColor = Color.FromRgb(${c2.r}, ${c2.g}, ${c2.b});
        public bool RainbowMode = ${config.rainbowMode ? 'true' : 'false'};
        public int MaxPoints = ${Math.round(config.trailLength)};
        public double BaseSize = ${f(config.size, 2).replace('f', '')};
        public double Density = ${f(config.density, 2).replace('f', '')};
        public double GlowPx = ${f(config.glow, 1).replace('f', '')};
        public double Spread = ${f(config.spread, 2).replace('f', '')};
        public double FadeMs = ${Math.round(config.fadeMs)};
        public double Smoothing = ${f(config.smoothing, 2).replace('f', '')};
        public bool TrailEnabled = true;

        private readonly List<TrailPoint> _points = new List<TrailPoint>();
        private readonly List<Particle> _particles = new List<Particle>();
        private readonly Random _rng = new Random();
        private readonly Stopwatch _sw = Stopwatch.StartNew();

        private double _lastTime = 0;
        private double _smoothX = 0;
        private double _smoothY = 0;
        private double _lastEmitX = 0;
        private double _lastEmitY = 0;
        private double _dotAccum = 0;
        private double _hue = 190;
        private bool _hasPos = false;
        private Window _owner;

        public TrailHost(Window owner)
        {
            _owner = owner;
            _visual = new DrawingVisual();
            _visuals = new VisualCollection(this);
            _visuals.Add(_visual);
        }

        protected override int VisualChildrenCount
        {
            get { return _visuals.Count; }
        }

        protected override Visual GetVisualChild(int index)
        {
            return _visuals[index];
        }

        public void ClearTrail()
        {
            _points.Clear();
            _particles.Clear();
        }

        private Color HslToColor(double h, double s, double l)
        {
            double hn = ((h % 360.0) + 360.0) % 360.0;
            double c = (1.0 - Math.Abs(2.0 * l - 1.0)) * s;
            double x = c * (1.0 - Math.Abs(((hn / 60.0) % 2.0) - 1.0));
            double m = l - c / 2.0;
            double r1 = 0, g1 = 0, b1 = 0;
            if (hn < 60) { r1 = c; g1 = x; }
            else if (hn < 120) { r1 = x; g1 = c; }
            else if (hn < 180) { g1 = c; b1 = x; }
            else if (hn < 240) { g1 = x; b1 = c; }
            else if (hn < 300) { r1 = x; b1 = c; }
            else { r1 = c; b1 = x; }
            return Color.FromRgb(
                (byte)Math.Max(0, Math.Min(255, (int)Math.Round((r1 + m) * 255))),
                (byte)Math.Max(0, Math.Min(255, (int)Math.Round((g1 + m) * 255))),
                (byte)Math.Max(0, Math.Min(255, (int)Math.Round((b1 + m) * 255)))
            );
        }

        private Color PickColor(double t, double hue)
        {
            if (RainbowMode)
            {
                return HslToColor(hue, 0.90, 0.62);
            }
            if (t < 0) t = 0;
            if (t > 1) t = 1;
            byte r = (byte)(PrimaryColor.R + (SecondaryColor.R - PrimaryColor.R) * t);
            byte g = (byte)(PrimaryColor.G + (SecondaryColor.G - PrimaryColor.G) * t);
            byte b = (byte)(PrimaryColor.B + (SecondaryColor.B - PrimaryColor.B) * t);
            return Color.FromRgb(r, g, b);
        }

        private Color WithAlpha(Color c, double alpha)
        {
            if (alpha < 0) alpha = 0;
            if (alpha > 1) alpha = 1;
            return Color.FromArgb((byte)(alpha * 255.0), c.R, c.G, c.B);
        }

        private void SpawnParticle(double x, double y, double vx, double vy, double hue, bool isRing, double sizeScale, double lifeScale, double grow)
        {
            if (_particles.Count >= 320) _particles.RemoveAt(0);
            Particle p = new Particle();
            p.X = x;
            p.Y = y;
            p.VX = vx;
            p.VY = vy;
            p.Age = 0;
            p.Life = FadeMs * (0.72 + _rng.NextDouble() * 0.55) * lifeScale;
            p.Size = Math.Max(0.7, BaseSize * sizeScale * (0.65 + _rng.NextDouble() * 0.6));
            p.Col = PickColor(_rng.NextDouble(), hue + (_rng.NextDouble() - 0.5) * 28.0);
            p.IsRing = isRing;
            p.Grow = grow;
            _particles.Add(p);
        }

        public void Step(double physX, double physY)
        {
            double now = _sw.Elapsed.TotalMilliseconds;
            if (_lastTime <= 0) _lastTime = now;
            double dt = now - _lastTime;
            if (dt < 4) dt = 4;
            if (dt > 48) dt = 48;
            _lastTime = now;
            _hue = (_hue + dt * 0.095) % 360.0;

            Point dip = new Point(physX, physY);
            PresentationSource src = PresentationSource.FromVisual(_owner);
            if (src != null && src.CompositionTarget != null)
            {
                dip = src.CompositionTarget.TransformFromDevice.Transform(dip);
            }
            double targetX = dip.X - _owner.Left;
            double targetY = dip.Y - _owner.Top;

            if (!_hasPos)
            {
                _smoothX = targetX;
                _smoothY = targetY;
                _lastEmitX = targetX;
                _lastEmitY = targetY;
                _hasPos = true;
            }

            double lerpRate = 1.0 - Math.Pow(1.0 - Smoothing, dt / 16.67);
            double prevX = _smoothX;
            double prevY = _smoothY;
            _smoothX += (targetX - _smoothX) * lerpRate;
            _smoothY += (targetY - _smoothY) * lerpRate;

            double dx = _smoothX - prevX;
            double dy = _smoothY - prevY;
            double dist = Math.Sqrt(dx * dx + dy * dy);

            if (TrailEnabled && dist > 0.4)
            {
                TrailPoint tp = new TrailPoint();
                tp.X = _smoothX;
                tp.Y = _smoothY;
                tp.Age = 0;
                tp.Life = FadeMs * (0.65 + (MaxPoints / 40.0) * 0.55);
                tp.Hue = _hue;
                _points.Add(tp);
                while (_points.Count > MaxPoints) _points.RemoveAt(0);

                double emitDx = _smoothX - _lastEmitX;
                double emitDy = _smoothY - _lastEmitY;
                double emitDist = Math.Sqrt(emitDx * emitDx + emitDy * emitDy);

                if (StyleMode == 3)
                {
                    _dotAccum += emitDist;
                    double spacing = Math.Max(7.0, BaseSize * 3.8 - Density * 0.6);
                    if (_dotAccum >= spacing)
                    {
                        _dotAccum = 0;
                        SpawnParticle(_smoothX, _smoothY, (_rng.NextDouble() - 0.5) * 0.015 * Spread, (_rng.NextDouble() - 0.5) * 0.015 * Spread, _hue, false, 0.95, 0.9, 0);
                        _lastEmitX = _smoothX;
                        _lastEmitY = _smoothY;
                    }
                }
                else if (StyleMode == 4)
                {
                    _dotAccum += emitDist;
                    double spacing = Math.Max(12.0, 26.0 - Density * 3.0);
                    if (_dotAccum >= spacing)
                    {
                        _dotAccum = 0;
                        SpawnParticle(_smoothX, _smoothY, (_rng.NextDouble() - 0.5) * 0.01 * Spread, (_rng.NextDouble() - 0.5) * 0.01 * Spread, _hue, true, 1.25, 1.0, 0.032);
                        _lastEmitX = _smoothX;
                        _lastEmitY = _smoothY;
                    }
                }
                else if (Density > 0)
                {
                    int steps = Math.Min(4, (int)Math.Floor((emitDist / 6.5) * Math.Max(0.2, Density * 0.55)));
                    if (steps > 0)
                    {
                        for (int i = 0; i < steps; i++)
                        {
                            double frac = (double)(i + 1) / (steps + 1);
                            double px = _lastEmitX + emitDx * frac;
                            double py = _lastEmitY + emitDy * frac;
                            double spreadMag = (StyleMode == 2 ? 0.048 : 0.032) * Spread;
                            double ang = _rng.NextDouble() * Math.PI * 2.0;
                            double drift = _rng.NextDouble() * spreadMag;
                            double lift = (StyleMode == 2) ? -0.018 * Spread : 0;

                            if (StyleMode == 2 || StyleMode == 1 || _rng.NextDouble() < 0.72)
                            {
                                SpawnParticle(
                                    px + (_rng.NextDouble() - 0.5) * 4.0 * Spread,
                                    py + (_rng.NextDouble() - 0.5) * 4.0 * Spread,
                                    Math.Cos(ang) * drift - dx * 0.008,
                                    Math.Sin(ang) * drift + lift - dy * 0.008,
                                    _hue,
                                    false,
                                    StyleMode == 2 ? 0.8 : 0.55,
                                    StyleMode == 2 ? 1.15 : 0.75,
                                    0
                                );
                            }
                        }
                        _lastEmitX = _smoothX;
                        _lastEmitY = _smoothY;
                    }
                }
            }

            for (int i = _points.Count - 1; i >= 0; i--)
            {
                _points[i].Age += dt;
                if (_points[i].Age >= _points[i].Life) _points.RemoveAt(i);
            }

            double drag = Math.Pow(0.955, dt / 16.67);
            for (int i = _particles.Count - 1; i >= 0; i--)
            {
                Particle p = _particles[i];
                p.Age += dt;
                if (p.Age >= p.Life) { _particles.RemoveAt(i); continue; }
                p.X += p.VX * dt;
                p.Y += p.VY * dt;
                p.VX *= drag;
                p.VY *= drag;
                if (p.Grow > 0) p.Size += p.Grow * dt;
            }

            DrawFrame(now);
        }

        private void DrawFrame(double nowMs)
        {
            using (DrawingContext dc = _visual.RenderOpen())
            {
                int len = _points.Count;
                if ((StyleMode == 0 || StyleMode == 1 || StyleMode == 5) && len >= 2)
                {
                    double glowFactor = Math.Max(1.0, 1.0 + GlowPx / 12.0);
                    for (int i = 1; i < len; i++)
                    {
                        TrailPoint p0 = _points[i - 1];
                        TrailPoint p1 = _points[i];
                        double t = (double)i / (len - 1);
                        double lifeFade = Math.Max(0.0, 1.0 - p1.Age / p1.Life);
                        double alpha = Math.Pow(t, StyleMode == 1 ? 1.45 : 1.15) * lifeFade;
                        if (alpha <= 0.02) continue;

                        Color col = PickColor(1.0 - t, p1.Hue);
                        double wCore = Math.Max(0.6, BaseSize * Math.Pow(t, 0.85));

                        // Outer soft neon halo
                        if (GlowPx > 0.5)
                        {
                            Pen glowPen = new Pen(new SolidColorBrush(WithAlpha(col, alpha * 0.28)), wCore * glowFactor * 1.45);
                            glowPen.StartLineCap = PenLineCap.Round;
                            glowPen.EndLineCap = PenLineCap.Round;
                            dc.DrawLine(glowPen, new Point(p0.X, p0.Y), new Point(p1.X, p1.Y));
                        }

                        // Color strand
                        Pen midPen = new Pen(new SolidColorBrush(WithAlpha(col, alpha * 0.88)), wCore * 1.05);
                        midPen.StartLineCap = PenLineCap.Round;
                        midPen.EndLineCap = PenLineCap.Round;
                        dc.DrawLine(midPen, new Point(p0.X, p0.Y), new Point(p1.X, p1.Y));

                        // Crisp white filament
                        Pen corePen = new Pen(new SolidColorBrush(WithAlpha(Colors.White, alpha * 0.85)), Math.Max(0.5, wCore * 0.45));
                        corePen.StartLineCap = PenLineCap.Round;
                        corePen.EndLineCap = PenLineCap.Round;
                        dc.DrawLine(corePen, new Point(p0.X, p0.Y), new Point(p1.X, p1.Y));

                        if (StyleMode == 5)
                        {
                            double ang = Math.Atan2(p1.Y - p0.Y, p1.X - p0.X) + Math.PI / 2.0;
                            double env = Math.Sin(t * Math.PI);
                            double o0 = Math.Sin(nowMs * 0.012 + (i - 1) * 0.75) * 4.5 * env;
                            double o1 = Math.Sin(nowMs * 0.012 + i * 0.75) * 4.5 * env;
                            Pen wavePen = new Pen(new SolidColorBrush(WithAlpha(SecondaryColor, alpha * 0.55)), Math.Max(0.6, wCore * 0.65));
                            wavePen.StartLineCap = PenLineCap.Round;
                            wavePen.EndLineCap = PenLineCap.Round;
                            dc.DrawLine(
                                wavePen,
                                new Point(p0.X + Math.Cos(ang) * o0, p0.Y + Math.Sin(ang) * o0),
                                new Point(p1.X + Math.Cos(ang) * o1, p1.Y + Math.Sin(ang) * o1)
                            );
                        }
                    }

                    if (StyleMode == 1)
                    {
                        TrailPoint head = _points[len - 1];
                        double hf = Math.Max(0.0, 1.0 - head.Age / head.Life);
                        Color hc = PickColor(0, head.Hue);
                        double r = BaseSize * 1.45;
                        dc.DrawEllipse(new SolidColorBrush(WithAlpha(hc, hf * 0.35)), null, new Point(head.X, head.Y), r * 2.2, r * 2.2);
                        dc.DrawEllipse(new SolidColorBrush(WithAlpha(Colors.White, hf * 0.95)), null, new Point(head.X, head.Y), r, r);
                    }
                }

                for (int i = 0; i < _particles.Count; i++)
                {
                    Particle p = _particles[i];
                    double prog = p.Age / p.Life;
                    double alpha = Math.Pow(1.0 - prog, 1.35);
                    if (alpha <= 0.02) continue;

                    Point pt = new Point(p.X, p.Y);
                    if (p.IsRing)
                    {
                        Pen ringPen = new Pen(new SolidColorBrush(WithAlpha(p.Col, alpha * 0.85)), Math.Max(0.7, 1.6 * (1.0 - prog * 0.6)));
                        dc.DrawEllipse(null, ringPen, pt, p.Size, p.Size);
                    }
                    else
                    {
                        double r = Math.Max(0.5, p.Size * (1.0 - prog * 0.55));
                        if (GlowPx > 1.0)
                        {
                            dc.DrawEllipse(new SolidColorBrush(WithAlpha(p.Col, alpha * 0.28)), null, pt, r * 2.2, r * 2.2);
                        }
                        dc.DrawEllipse(new SolidColorBrush(WithAlpha(p.Col, alpha)), null, pt, r, r);
                        if (r > 1.2)
                        {
                            dc.DrawEllipse(new SolidColorBrush(WithAlpha(Colors.White, alpha * 0.7)), null, pt, r * 0.45, r * 0.45);
                        }
                    }
                }
            }
        }
    }

    public static class NativeMethods
    {
        public const int GWL_EXSTYLE = -20;
        public const int WS_EX_LAYERED = 0x00080000;
        public const int WS_EX_TRANSPARENT = 0x00000020;
        public const int WS_EX_TOOLWINDOW = 0x00000080;
        public const int WS_EX_NOACTIVATE = 0x08000000;
        public const int WM_HOTKEY = 0x0312;
        public const int MOD_ALT = 0x0001;
        public const int MOD_CONTROL = 0x0002;
        public const int VK_M = 0x4D;
        public const int HOTKEY_ID = 9001;
        public const uint SPI_SETMOUSETRAILS = 0x005D;
        public const uint SPIF_UPDATEINIFILE = 0x01;
        public const uint SPIF_SENDCHANGE = 0x02;

        [DllImport("user32.dll")]
        public static extern bool GetCursorPos(out POINT lpPoint);

        [DllImport("user32.dll")]
        public static extern int GetWindowLong(IntPtr hWnd, int nIndex);

        [DllImport("user32.dll")]
        public static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);

        [DllImport("user32.dll")]
        public static extern bool RegisterHotKey(IntPtr hWnd, int id, int fsModifiers, int vk);

        [DllImport("user32.dll")]
        public static extern bool UnregisterHotKey(IntPtr hWnd, int id);

        [DllImport("user32.dll")]
        public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);
    }

    public class Runner
    {
        private Window _window;
        private TrailHost _host;
        private Forms.NotifyIcon _tray;
        private Forms.ToolStripMenuItem _toggleItem;

        public void Run(bool disableBuiltInTrail)
        {
            if (disableBuiltInTrail)
            {
                NativeMethods.SystemParametersInfo(
                    NativeMethods.SPI_SETMOUSETRAILS,
                    0,
                    IntPtr.Zero,
                    NativeMethods.SPIF_UPDATEINIFILE | NativeMethods.SPIF_SENDCHANGE
                );
            }

            _window = new Window();
            _window.Title = "LumenTrail Overlay";
            _window.WindowStyle = WindowStyle.None;
            _window.AllowsTransparency = true;
            _window.Background = Brushes.Transparent;
            _window.Topmost = true;
            _window.ShowInTaskbar = false;
            _window.IsHitTestVisible = false;
            _window.ResizeMode = ResizeMode.NoResize;
            _window.Left = SystemParameters.VirtualScreenLeft;
            _window.Top = SystemParameters.VirtualScreenTop;
            _window.Width = SystemParameters.VirtualScreenWidth;
            _window.Height = SystemParameters.VirtualScreenHeight;

            _host = new TrailHost(_window);
            _window.Content = _host;

            _window.SourceInitialized += OnSourceInitialized;
            _window.Closed += OnClosed;

            SetupTray();

            CompositionTarget.Rendering += OnRender;
            Application app = new Application();
            app.ShutdownMode = ShutdownMode.OnMainWindowClose;
            app.Run(_window);
        }

        private void SetupTray()
        {
            _tray = new Forms.NotifyIcon();
            _tray.Text = "LumenTrail (Ctrl+Alt+M to toggle Normal Mouse)";
            _tray.Icon = Drawing.SystemIcons.Application;
            _tray.Visible = true;

            Forms.ContextMenuStrip menu = new Forms.ContextMenuStrip();
            _toggleItem = new Forms.ToolStripMenuItem("Switch to Normal Mouse (Ctrl+Alt+M)");
            _toggleItem.Click += delegate { ToggleTrail(); };
            menu.Items.Add(_toggleItem);

            Forms.ToolStripMenuItem disableWin = new Forms.ToolStripMenuItem("Disable Built-in Windows Trail");
            disableWin.Click += delegate {
                NativeMethods.SystemParametersInfo(NativeMethods.SPI_SETMOUSETRAILS, 0, IntPtr.Zero, NativeMethods.SPIF_UPDATEINIFILE | NativeMethods.SPIF_SENDCHANGE);
            };
            menu.Items.Add(disableWin);

            menu.Items.Add(new Forms.ToolStripSeparator());

            Forms.ToolStripMenuItem exitItem = new Forms.ToolStripMenuItem("Exit LumenTrail (Normal Mouse)");
            exitItem.Click += delegate {
                _window.Close();
            };
            menu.Items.Add(exitItem);

            _tray.ContextMenuStrip = menu;
            _tray.DoubleClick += delegate { ToggleTrail(); };
        }

        private void ToggleTrail()
        {
            _host.TrailEnabled = !_host.TrailEnabled;
            if (!_host.TrailEnabled)
            {
                _host.ClearTrail();
                _toggleItem.Text = "Enable Neon Trail (Ctrl+Alt+M)";
                _tray.Text = "LumenTrail - Normal Mouse Mode";
            }
            else
            {
                _toggleItem.Text = "Switch to Normal Mouse (Ctrl+Alt+M)";
                _tray.Text = "LumenTrail - Neon Trail Active";
            }
        }

        private void OnSourceInitialized(object sender, EventArgs e)
        {
            IntPtr hwnd = new WindowInteropHelper(_window).Handle;
            int ex = NativeMethods.GetWindowLong(hwnd, NativeMethods.GWL_EXSTYLE);
            NativeMethods.SetWindowLong(hwnd, NativeMethods.GWL_EXSTYLE,
                ex | NativeMethods.WS_EX_LAYERED | NativeMethods.WS_EX_TRANSPARENT | NativeMethods.WS_EX_TOOLWINDOW | NativeMethods.WS_EX_NOACTIVATE);

            HwndSource source = HwndSource.FromHwnd(hwnd);
            if (source != null)
            {
                source.AddHook(WndProc);
            }
            NativeMethods.RegisterHotKey(hwnd, NativeMethods.HOTKEY_ID, NativeMethods.MOD_CONTROL | NativeMethods.MOD_ALT, NativeMethods.VK_M);
        }

        private IntPtr WndProc(IntPtr hwnd, int msg, IntPtr wParam, IntPtr lParam, ref bool handled)
        {
            if (msg == NativeMethods.WM_HOTKEY && wParam.ToInt32() == NativeMethods.HOTKEY_ID)
            {
                ToggleTrail();
                handled = true;
            }
            return IntPtr.Zero;
        }

        private void OnRender(object sender, EventArgs e)
        {
            POINT pt;
            if (NativeMethods.GetCursorPos(out pt))
            {
                _host.Step(pt.X, pt.Y);
            }
        }

        private void OnClosed(object sender, EventArgs e)
        {
            CompositionTarget.Rendering -= OnRender;
            IntPtr hwnd = new WindowInteropHelper(_window).Handle;
            NativeMethods.UnregisterHotKey(hwnd, NativeMethods.HOTKEY_ID);
            if (_tray != null)
            {
                _tray.Visible = false;
                _tray.Dispose();
            }
        }
    }
}
"@

$runner = New-Object LumenTrailApp.Runner
$runner.Run($${config.disableWindowsNativeTrail ? 'true' : 'false'})
`;
}

export function generateLauncherBat(): string {
  return `@echo off
title LumenTrail Launcher
start "" powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0NeonTrail.ps1"
exit
`;
}

export function generateDisableWindowsTrailBat(): string {
  return `@echo off
echo Disabling built-in Windows 11 pointer trail...
reg add "HKCU\\Control Panel\\Mouse" /v MouseTrails /t REG_SZ /d 0 /f >nul
powershell.exe -NoProfile -Command "Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class M { [DllImport(\"user32.dll\")] public static extern bool SystemParametersInfo(uint a, uint b, IntPtr c, uint d); }'; [M]::SystemParametersInfo(0x005D, 0, [IntPtr]::Zero, 3) | Out-Null"
echo Done! Built-in Windows mouse trail is now turned off.
pause
`;
}

export function generateUserscript(config: TrailConfig): string {
  const payload = JSON.stringify(
    {
      style: config.style,
      c1: config.primaryColor,
      c2: config.secondaryColor,
      rainbow: config.rainbowMode,
      len: Math.round(config.trailLength),
      size: config.size,
      density: config.density,
      glow: config.glow,
      spread: config.spread,
      fade: Math.round(config.fadeMs),
      smooth: config.smoothing,
      burst: config.clickBurst,
    },
    null,
    2
  );

  return `// ==UserScript==
// @name         LumenTrail — Custom Neon Mouse Trail
// @namespace    lumentrail.local
// @version      1.0
// @description  Compact neon particle mouse trail across websites. Press Alt+M anytime to switch back to your normal mouse.
// @match        *://*/*
// @grant        none
// ==/UserScript==

(function () {
  if (window.__lumenTrailLoaded) return;
  window.__lumenTrailLoaded = true;

  const CFG = ${payload};
  let enabled = true;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483647;';
  document.documentElement.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const hex = (s) => {
    const n = parseInt(s.replace('#',''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const rgb1 = hex(CFG.c1), rgb2 = hex(CFG.c2);
  const pick = (t, hue) => {
    if (CFG.rainbow) return \`hsla(\${hue % 360},90%,62%,\`;
    const r = Math.round(rgb1[0] + (rgb2[0] - rgb1[0]) * t);
    const g = Math.round(rgb1[1] + (rgb2[1] - rgb1[1]) * t);
    const b = Math.round(rgb1[2] + (rgb2[2] - rgb1[2]) * t);
    return \`rgba(\${r},\${g},\${b},\`;
  };

  let pts = [], parts = [], tx = 0, ty = 0, sx = 0, sy = 0, has = false, hue = 190, last = 0;
  window.addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    if (!has) { sx = tx; sy = ty; has = true; }
  }, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (e.altKey && (e.key === 'm' || e.key === 'M')) {
      enabled = !enabled;
      if (!enabled) { pts = []; parts = []; }
    }
  });
  window.addEventListener('pointerdown', (e) => {
    if (!enabled || !CFG.burst) return;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      const sp = 0.08 + Math.random() * 0.1;
      parts.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, age: 0, life: CFG.fade*0.8, size: CFG.size*0.7, hue: hue + i*10, t: Math.random() });
    }
  }, { passive: true });

  function frame(ts) {
    if (!last) last = ts;
    const dt = Math.min(48, Math.max(4, ts - last));
    last = ts;
    hue = (hue + dt * 0.095) % 360;
    if (has) {
      const k = 1 - Math.pow(1 - CFG.smooth, dt / 16.67);
      const px = sx, py = sy;
      sx += (tx - sx) * k; sy += (ty - sy) * k;
      const d = Math.hypot(sx - px, sy - py);
      if (enabled && d > 0.4) {
        pts.push({ x: sx, y: sy, age: 0, life: CFG.fade, hue });
        while (pts.length > CFG.len) pts.shift();
        if (CFG.density > 0 && Math.random() < Math.min(1, CFG.density * 0.42)) {
          const a = Math.random() * Math.PI * 2;
          const sp = Math.random() * 0.032 * CFG.spread;
          parts.push({ x: sx, y: sy, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, age: 0, life: CFG.fade*0.9, size: CFG.size*0.58, hue, t: Math.random() });
        }
      }
    }
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let i = pts.length - 1; i >= 0; i--) { pts[i].age += dt; if (pts[i].age >= pts[i].life) pts.splice(i, 1); }
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i-1], p1 = pts[i], t = i / (pts.length - 1);
      const a = Math.pow(t, 1.2) * Math.max(0, 1 - p1.age / p1.life);
      ctx.shadowBlur = CFG.glow;
      ctx.shadowColor = pick(1 - t, p1.hue) + '0.9)';
      ctx.strokeStyle = pick(1 - t, p1.hue) + (a * 0.85).toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.6, CFG.size * t);
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.age += dt;
      if (p.age >= p.life) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const a = Math.pow(1 - p.age / p.life, 1.35);
      ctx.shadowBlur = CFG.glow * 0.8;
      ctx.shadowColor = pick(p.t, p.hue) + a.toFixed(3) + ')';
      ctx.fillStyle = pick(p.t, p.hue) + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.5, p.size * a), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
`;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
