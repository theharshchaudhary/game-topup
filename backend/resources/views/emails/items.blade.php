<table width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border-collapse:collapse;font-size:14px;">
@foreach ($order->items as $item)
<tr>
<td style="padding:10px 0;border-bottom:1px solid #e2e8f0;"><strong>{{ $item->game_title }}</strong><br>{{ $item->denomination_name }} &times; {{ $item->quantity }}@if ($item->player_id)<br><span style="color:#64748b;">ID: {{ $item->player_id }}@if ($item->server_id) &middot; Server: {{ $item->server_id }}@endif</span>@endif</td>
<td align="right" style="padding:10px 0;border-bottom:1px solid #e2e8f0;white-space:nowrap;vertical-align:top;">{{ $settings->money($item->price * $item->quantity) }}</td>
</tr>
@endforeach
</table>
