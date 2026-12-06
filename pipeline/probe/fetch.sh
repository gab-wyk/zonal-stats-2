#!/bin/bash
B="https://results.elections.org.za/home/LGEPublicReports"
mkdir -p probe-out
for e in 1887 1091; do
  curl -sS -m 120 "$B/$e/Downloadable%20Party%20Results/NC.csv" -o probe-out/nc_$e.csv -w "%{http_code} %{size_download} $e\n"
  head -c 4000 probe-out/nc_$e.csv > probe-out/nc_$e.head; wc -l probe-out/nc_$e.csv; rm probe-out/nc_$e.csv
done
