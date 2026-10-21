// The /project-state/ page: for each project — an organisation on GitHub —
// its latest release, then every open issue and pull request in any of its
// repositories, oldest first. All fetched from GitHub by the browser.
//
// One unauthenticated search request covers every repository in all the
// organisations, present or future; the search endpoint allows ten calls a
// minute per address. The release is one call per project against the
// repository that carries the project's releases, out of the sixty an hour
// the rest of the API allows. All of it answers with CORS headers.
(function(){
  var PROJECTS=[
    {org:"spangap",   name:"Spangap",    releases:"spangap/spangap-demo"},
    {org:"reticulous",name:"Reticulous", releases:"reticulous/reticulous"},
    {org:"sim-mesh",  name:"sim-mesh",   releases:"sim-mesh/sim-mesh"}
  ];
  var EXCERPT=180;
  var API="https://api.github.com";
  var HEADERS={Accept:"application/vnd.github+json"};

  var summary=document.getElementById("state-summary");
  var root=document.getElementById("state");

  function check(res){
    if(res.ok)return res.json();
    var reset=res.headers.get("x-ratelimit-reset");
    if((res.status===403||res.status===429)&&reset){
      var at=new Date(reset*1000);
      throw new Error("GitHub is rate-limiting this address; try again after "+at.toLocaleTimeString()+".");
    }
    var err=new Error("GitHub answered "+res.status+" "+res.statusText+".");
    err.status=res.status;
    throw err;
  }

  function searchUrl(page){
    var q=PROJECTS.map(function(p){return "org:"+p.org}).join("+")+"+state:open+archived:false";
    return API+"/search/issues?q="+q+"&sort=created&order=asc&per_page=100&page="+page;
  }
  function fetchOpen(page,acc){
    return fetch(searchUrl(page),{headers:HEADERS}).then(check).then(function(data){
      acc=acc.concat(data.items||[]);
      if(acc.length<data.total_count&&(data.items||[]).length===100&&page<10)return fetchOpen(page+1,acc);
      return acc;
    });
  }

  // null when the repository has no release; an Error for anything else.
  function fetchRelease(repo){
    return fetch(API+"/repos/"+repo+"/releases/latest",{headers:HEADERS}).then(check).catch(function(err){
      if(err.status===404)return null;
      return err;
    });
  }

  // A release that is republished in place keeps its original published_at;
  // the assets' updated_at say when it last actually changed.
  function releaseDate(rel){
    var t=new Date(rel.published_at||rel.created_at).getTime();
    (rel.assets||[]).forEach(function(a){
      var u=new Date(a.updated_at).getTime();
      if(u>t)t=u;
    });
    return new Date(t);
  }

  function age(when){
    var ms=Date.now()-(when instanceof Date?when:new Date(when)).getTime();
    var d=Math.floor(ms/86400000);
    if(d<1){var h=Math.floor(ms/3600000);return h<1?"under an hour":h+(h===1?" hour":" hours")}
    if(d<14)return d+(d===1?" day":" days");
    if(d<60){var w=Math.floor(d/7);return w+" weeks"}
    if(d<365){var m=Math.floor(d/30);return m+" months"}
    var y=Math.floor(d/365),rm=Math.floor((d%365)/30);
    return y+(y===1?" year":" years")+(rm?" "+rm+(rm===1?" month":" months"):"");
  }

  function excerpt(body){
    if(!body)return "";
    var t=body
      .replace(/<!--[\s\S]*?-->/g," ")
      .replace(/```[\s\S]*?```/g," ")
      .replace(/`([^`]*)`/g,"$1")
      .replace(/!\[[^\]]*\]\([^)]*\)/g," ")
      .replace(/\[([^\]]*)\]\([^)]*\)/g,"$1")
      .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm,"")
      .replace(/[*_~]{1,3}([^*_~]+)[*_~]{1,3}/g,"$1")
      .replace(/\s+/g," ")
      .trim();
    if(t.length>EXCERPT)t=t.slice(0,EXCERPT).replace(/\s+\S*$/,"")+"…";
    return t;
  }

  function el(tag,cls,text){
    var e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text!=null)e.textContent=text;
    return e;
  }
  function text(t){return document.createTextNode(t)}
  function link(href,label,cls){
    var a=el("a",cls,label);a.href=href;return a;
  }
  // Only ever link into github.com. Anything else that turns up in a URL
  // field is dropped rather than rendered as a link.
  function githubUrl(u){
    return typeof u==="string"&&u.indexOf("https://github.com/")===0?u:null;
  }
  function linkOrText(href,label,cls){
    var ok=githubUrl(href);
    return ok?link(ok,label,cls):el("span",cls,label);
  }

  function row(it){
    var full=it.repository_url.replace(/^.*\/repos\//,"");
    var repo=full.split("/")[1];
    var isPr=!!it.pull_request;
    var tr=document.createElement("tr");

    var tdAge=el("td","age",age(it.created_at));
    tdAge.title="Opened "+new Date(it.created_at).toLocaleDateString();
    tr.appendChild(tdAge);

    var tdRepo=el("td","repo");
    tdRepo.appendChild(link("https://github.com/"+full,repo));
    tr.appendChild(tdRepo);

    var tdWhat=el("td","what");
    tdWhat.appendChild(el("span","kind"+(isPr?" pr":"")+(it.draft?" draft":""),isPr?(it.draft?"draft PR":"PR"):"issue"));
    tdWhat.appendChild(linkOrText(it.html_url,it.title));
    tdWhat.appendChild(el("span","num"," #"+it.number));
    var ex=excerpt(it.body);
    if(ex)tdWhat.appendChild(el("span","excerpt",ex));
    tr.appendChild(tdWhat);

    var tdWho=el("td","who");
    tdWho.appendChild(linkOrText(it.user&&it.user.html_url,it.user?it.user.login:"?"));
    tr.appendChild(tdWho);
    return tr;
  }

  function releaseLine(p,rel){
    var line=el("p","state-release");
    if(rel instanceof Error){
      line.className+=" state-error";
      line.textContent="Could not load the latest release: "+rel.message;
      return line;
    }
    line.appendChild(el("b",null,"Latest release"));
    if(!rel){
      line.appendChild(text(": none yet in "));
      line.appendChild(link("https://github.com/"+p.releases,p.releases));
      line.appendChild(text("."));
      return line;
    }
    line.appendChild(text(": "));
    line.appendChild(linkOrText(rel.html_url,rel.name||rel.tag_name));
    if(rel.name&&rel.tag_name&&rel.name!==rel.tag_name)line.appendChild(el("code",null,rel.tag_name));
    if(rel.prerelease)line.appendChild(el("span","kind","pre-release"));
    var when=releaseDate(rel);
    var ago=el("span","when",age(when)+" ago");
    ago.title=when.toLocaleString();
    line.appendChild(text(", "));
    line.appendChild(ago);
    line.appendChild(text(", from "));
    line.appendChild(link("https://github.com/"+p.releases,p.releases));
    line.appendChild(text("."));
    return line;
  }

  function section(p,rel,items){
    var sec=el("section","state-project");
    var h=el("h2");
    h.appendChild(link("https://github.com/"+p.org,p.name));
    sec.appendChild(h);
    sec.appendChild(releaseLine(p,rel));

    if(!items.length){
      sec.appendChild(el("p","state-none","Nothing open."));
      return sec;
    }
    var issues=0,prs=0;
    items.forEach(function(it){if(it.pull_request)prs++;else issues++});
    sec.appendChild(el("p","state-count",
      (issues?issues+(issues===1?" issue":" issues"):"")+
      (issues&&prs?" and ":"")+
      (prs?prs+(prs===1?" pull request":" pull requests"):"")+" open."));

    var wrap=el("div","tablewrap");
    var table=el("table","state-table");
    var thead=el("thead"),hr=el("tr");
    ["Open for","Repository","What","Opened by"].forEach(function(t){hr.appendChild(el("th",null,t))});
    thead.appendChild(hr);table.appendChild(thead);
    var tbody=el("tbody");
    items.forEach(function(it){tbody.appendChild(row(it))});
    table.appendChild(tbody);
    wrap.appendChild(table);
    sec.appendChild(wrap);
    return sec;
  }

  function render(open,releases){
    var byOrg={};
    open.forEach(function(it){
      var org=it.repository_url.replace(/^.*\/repos\//,"").split("/")[0];
      (byOrg[org]=byOrg[org]||[]).push(it);
    });
    PROJECTS.forEach(function(p,i){
      root.appendChild(section(p,releases[i],byOrg[p.org]||[]));
    });
    var issues=0,prs=0;
    open.forEach(function(it){if(it.pull_request)prs++;else issues++});
    summary.innerHTML="";
    summary.appendChild(el("b",null,issues+(issues===1?" issue":" issues")));
    summary.appendChild(text(" and "));
    summary.appendChild(el("b",null,prs+(prs===1?" pull request":" pull requests")));
    summary.appendChild(text(" open across the "+PROJECTS.length+" projects, as of "+new Date().toLocaleTimeString()+"."));
  }

  Promise.all([fetchOpen(1,[])].concat(PROJECTS.map(function(p){return fetchRelease(p.releases)})))
    .then(function(all){render(all[0],all.slice(1))})
    .catch(function(err){
      summary.className="state-summary state-error";
      summary.textContent="Could not load the list: "+err.message;
    });
})();
