$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$inv = [Globalization.CultureInfo]::InvariantCulture
function Number([single] $n) { return $n.ToString('0.###', $inv) }
function Outline([string] $text, [string] $family, [System.Drawing.FontStyle] $style, [single] $size) {
    $font = [System.Drawing.FontFamily]::new($family)
    $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $path.AddString($text, $font, [int]$style, $size, [System.Drawing.PointF]::new(0,0), [System.Drawing.StringFormat]::GenericTypographic)
    $bounds = $path.GetBounds()
    $points = $path.PathPoints
    $types = $path.PathTypes
    $parts = [Collections.Generic.List[string]]::new()
    for ($i = 0; $i -lt $points.Length; $i++) {
        $kind = $types[$i] -band 7
        $p = $points[$i]
        if ($kind -eq 0) { $parts.Add("M$(Number $p.X) $(Number $p.Y)") }
        elseif ($kind -eq 1) { $parts.Add("L$(Number $p.X) $(Number $p.Y)") }
        elseif ($kind -eq 3) {
            $p2 = $points[$i+1]; $p3 = $points[$i+2]
            $parts.Add("C$(Number $p.X) $(Number $p.Y) $(Number $p2.X) $(Number $p2.Y) $(Number $p3.X) $(Number $p3.Y)")
            $i += 2
        }
        if (($types[$i] -band 128) -ne 0) { $parts.Add('Z') }
    }
    $result = @{ d = $parts -join ' '; x = $bounds.X; y = $bounds.Y; width = $bounds.Width; height = $bounds.Height; font = $family; style = $style.ToString(); text = $text }
    $path.Dispose(); $font.Dispose()
    return $result
}
@{
    wordmark = Outline 'Biyahe' 'Segoe UI' ([System.Drawing.FontStyle]::Bold) 100
    descriptor = Outline 'Tricycle Booking' 'Segoe UI' ([System.Drawing.FontStyle]::Regular) 32
} | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $PSScriptRoot 'type-outlines.json') -Encoding utf8
