import copy
import json
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ENRICHMENT_PATH = os.path.join(BASE_DIR, "simrs_mutu_enrichment.json")


def load_simrs_mutu_enrichment():
    if not os.path.exists(ENRICHMENT_PATH):
        return None
    with open(ENRICHMENT_PATH, encoding="utf-8") as f:
        return json.load(f)


def reconcile_hospital_indicators(hospital_indicators, enrichment=None):
    """Rekonsiliasi hospital_indicators dengan data keluar & kematian terverifikasi SIMRS (0 PII)."""
    if enrichment is None:
        enrichment = load_simrs_mutu_enrichment()
    if not enrichment:
        return hospital_indicators

    ppi = enrichment.get("ppiMutu", {})
    sim_ind = ppi.get("simrsIndicators")
    if not sim_ind:
        return hospital_indicators

    hosp = copy.deepcopy(hospital_indicators)
    A = hosp.get("availableBeds") or hosp.get("capacity", {}).get("total", 56) or 56
    sim_months = sim_ind.get("byMonth", {})

    tot_hp = 0
    tot_days = 0
    tot_d = 0
    tot_deaths = 0
    tot_deaths_gt48 = 0

    for m in hosp.get("monthly", []):
        m_key = m.get("month")
        T = m.get("days", 0)
        HP = m.get("hp", 0)
        sm = sim_months.get(m_key)
        if sm and T > 0:
            D = max(1, int(sm["discharges"]))
            Deaths = int(sm["deaths"])
            DeathsGt48 = int(sm["deathsGt48"])
            m["spreadsheetColorDischarges"] = m.get("discharges", 0)
            m["discharges"] = D
            m["deaths"] = Deaths
            m["deathsGt48"] = DeathsGt48
            m["deathsLt48"] = int(sm.get("deathsLt48", Deaths - DeathsGt48))
            m["blpl"] = int(sm.get("blpl", 0))
            m["aps"] = int(sm.get("aps", 0))
            m["pindah"] = int(sm.get("pindah", 0))
            m["simrsAvlosRuangan"] = sm.get("simrsAvlosRuangan")
            m["simrsAvlosTotal"] = sm.get("simrsAvlosTotal")
            m["bor"] = round((HP / (A * T)) * 100, 2)
            m["avlos"] = round(HP / D, 2)
            m["toi"] = round(((A * T) - HP) / D, 2)
            m["bto"] = round(D / A, 2)
            m["gdr"] = round((Deaths / D) * 1000, 2)
            m["ndr"] = round((DeathsGt48 / D) * 1000, 2)
        tot_hp += HP
        tot_days += T
        tot_d += m.get("discharges", 0)
        tot_deaths += m.get("deaths", 0)
        tot_deaths_gt48 += m.get("deathsGt48", 0)

    if tot_days > 0 and tot_d > 0:
        hosp["totalDays"] = tot_days
        hosp["totalHP"] = tot_hp
        hosp["totalDischarges"] = tot_d
        hosp["overall"] = {
            "bor": round((tot_hp / (A * tot_days)) * 100, 2),
            "avlos": round(tot_hp / tot_d, 2),
            "toi": round(((A * tot_days) - tot_hp) / tot_d, 2),
            "bto": round(tot_d / A, 2),
            "gdr": round((tot_deaths / tot_d) * 1000, 2),
            "ndr": round((tot_deaths_gt48 / tot_d) * 1000, 2),
        }

    hosp["source"] = "Terverifikasi SIMRS Rawat Inap + Sensus Harian EG2"
    hosp["dischargeBreakdown"] = sim_ind.get("dischargeBreakdown", {})
    hosp["simrsVerified"] = sim_ind
    return hosp


def apply_enrichment_to_payload(payload, hosp=None, enrichment=None):
    if enrichment is None:
        enrichment = load_simrs_mutu_enrichment()
    if hosp is not None:
        payload["hospitalIndicators"] = hosp
    if enrichment:
        if enrichment.get("ppiMutu"):
            payload["ppiMutu"] = enrichment["ppiMutu"]
        if enrichment.get("metadata"):
            payload["simrsMeta"] = enrichment["metadata"]
    return payload


def main():
    dash_path = os.path.join(BASE_DIR, "dashboard_data.json")
    hosp_path = os.path.join(BASE_DIR, "hospital_indicators.json")

    with open(dash_path, encoding="utf-8") as f:
        dashboard_data = json.load(f)

    with open(hosp_path, encoding="utf-8") as f:
        hosp = json.load(f)

    enrichment = load_simrs_mutu_enrichment()
    reconciled_hosp = reconcile_hospital_indicators(hosp, enrichment)
    apply_enrichment_to_payload(dashboard_data, reconciled_hosp, enrichment)

    with open(hosp_path, "w", encoding="utf-8") as f:
        json.dump(reconciled_hosp, f, ensure_ascii=False, indent=2)

    with open(dash_path, "w", encoding="utf-8") as f:
        json.dump(dashboard_data, f, ensure_ascii=False, indent=2)

    ov = reconciled_hosp.get("overall", {})
    print(
        f"Embedded reconciled hospitalIndicators & ppiMutu into dashboard_data.json: "
        f"D={reconciled_hosp.get('totalDischarges')}, BOR={ov.get('bor')}%, "
        f"AVLOS={ov.get('avlos')}h, TOI={ov.get('toi')}h, BTO={ov.get('bto')}x, "
        f"GDR={ov.get('gdr')}‰, NDR={ov.get('ndr')}‰"
    )


if __name__ == "__main__":
    main()
