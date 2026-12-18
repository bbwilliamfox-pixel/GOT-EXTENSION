import json, urllib.request, urllib.parse, zipfile, io, hashlib, sys
API="https://addons.mozilla.org/api/v5/addons/"
def get(url,limit=40*1024*1024):
    if urllib.parse.urlparse(url).scheme!="https": raise ValueError("HTTPS required")
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"QE-Extension-Forager/1.0"}),timeout=45) as r:
        data=r.read(limit+1)
        if len(data)>limit: raise ValueError("File too large")
        return data
queries=sys.argv[1:] or ["chatgpt","singlefile","stylus","copy as markdown"]
seen=set(); report=[]
with zipfile.ZipFile("extension-collection.zip","w",zipfile.ZIP_DEFLATED) as z:
    for q in queries[:20]:
        try:
            results=json.loads(get(API+"search/?"+urllib.parse.urlencode({"q":q,"page_size":5,"app":"firefox"})))["results"]
            for a in results:
                slug=a["slug"]
                if slug in seen or len(seen)>=30: continue
                seen.add(slug)
                try:
                    v=a["current_version"]; f=v["file"]; url=f["url"]
                    if urllib.parse.urlparse(url).hostname not in ("addons.mozilla.org","addons.cdn.mozilla.net"): raise ValueError("Unexpected package host")
                    data=get(url)
                    digest=f.get("hash","")
                    if digest.startswith("sha256:") and hashlib.sha256(data).hexdigest()!=digest[7:]: raise ValueError("Hash mismatch")
                    with zipfile.ZipFile(io.BytesIO(data)) as x:
                        manifest=json.loads(x.read("manifest.json"))
                    z.writestr("packages/"+slug+".xpi",data)
                    report.append({"slug":slug,"version":v["version"],"license":v.get("license"),"permissions":manifest.get("permissions",[]),"host_permissions":manifest.get("host_permissions",[]),"url":url,"status":"collected"})
                except Exception as e: report.append({"slug":slug,"status":"failed","error":str(e)})
        except Exception as e: report.append({"query":q,"status":"failed","error":str(e)})
    z.writestr("collection-report.json",json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
if not any(r["status"]=="collected" for r in report): sys.exit(1)
